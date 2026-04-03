import { useRef, useEffect, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion, animate, useMotionValue, useTransform } from 'framer-motion'
import confetti from 'canvas-confetti'
import { getEventId } from '../lib/eventId'
import { useLeaderboard } from '../hooks/useLeaderboard'
import type { LeaderboardData, LeaderboardTeam, Phase } from '../types'

// ---- AnimatedScore: カウントアップ ----

function AnimatedScore({ value }: { value: number }) {
  const motionVal = useMotionValue(value)
  const rounded = useTransform(motionVal, (v) => Math.round(v))
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    const unsub = rounded.on('change', setDisplay)
    return unsub
  }, [rounded])

  useEffect(() => {
    const controls = animate(motionVal, value, { duration: 0.8, ease: 'easeOut' })
    return controls.stop
  }, [value, motionVal])

  return <>{display}</>
}

// ---- FloatingPoint: +Npt が対象チーム行に飛んでくる ----

interface FloatingEntry {
  id: string
  teamId: string
  gain: number
  targetY: number
}

// ---- WaitingOverlay ----

function WaitingOverlay() {
  return (
    <motion.div
      style={overlayStyle}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>🎮</div>
        <h2 style={{ fontSize: 40, fontWeight: 800, color: '#fff' }}>準備中...</h2>
        <p style={{ color: 'rgba(255,255,255,0.6)', marginTop: 12, fontSize: 20 }}>
          もうしばらくお待ちください
        </p>
      </div>
    </motion.div>
  )
}

// ---- MidResultOverlay: 下位から順に上に積み上がる ----

function MidResultOverlay({ teams }: { teams: LeaderboardTeam[] }) {
  // rank昇順（1位が配列末尾）→ column-reverseで1位が最上部
  // staggerは index順（下位=早く、1位=最後）
  const sorted = [...teams].sort((a, b) => a.rank - b.rank) // 1位が先頭

  return (
    <motion.div
      style={{ ...overlayStyle, background: 'rgba(15,23,42,0.97)', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 24 }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <h2 style={{ fontSize: 36, fontWeight: 800, textAlign: 'center' }}>
        中間発表
      </h2>
      {/* 1位が先頭（上）、下位ほど早く出現するようdelayを逆順に設定 */}
      <div style={{ width: '100%', maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {sorted.map((team, i) => {
          // i=0が1位（最後に出現）、i=最大が最下位（最初に出現）
          const delay = (sorted.length - 1 - i) * 0.3
          return (
            <motion.div
              key={team.teamId}
              initial={{ opacity: 0, x: -60 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay, type: 'spring', stiffness: 180, damping: 22 }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '14px 24px',
                background: 'var(--surface)',
                borderRadius: 12,
                borderLeft: `5px solid ${team.color}`,
              }}
            >
              <span style={{ fontSize: 26, fontWeight: 800, color: team.color, width: 52 }}>
                {team.rank}位
              </span>
              <span style={{ flex: 1, fontSize: 22, fontWeight: 700 }}>{team.teamName}</span>
              <span style={{ fontSize: 24, fontWeight: 800 }}>{team.score}pt</span>
            </motion.div>
          )
        })}
      </div>
    </motion.div>
  )
}

// ---- FinalResultOverlay: スポットライト + 紙吹雪 ----

function FinalResultOverlay({ teams }: { teams: LeaderboardTeam[] }) {
  // rank昇順（1位が先頭）
  const sorted = [...teams].sort((a, b) => a.rank - b.rank)
  const winner = sorted[0]
  // 2位以下：レイアウトはrank昇順（2位が上）のまま
  const others = sorted.slice(1)
  // 全体のチーム数から紙吹雪・優勝表示のdelayを計算
  const winnerDelay = others.length * 0.25 + 0.6

  useEffect(() => {
    if (!winner) return

    // 紙吹雪 - 左右から2回ずつ
    const fire = (particleRatio: number, opts: confetti.Options) => {
      confetti({
        ...opts,
        particleCount: Math.floor(200 * particleRatio),
        scalar: 1.2,
      })
    }

    const shoot = () => {
      fire(0.25, { spread: 26, startVelocity: 55, origin: { x: 0.1, y: 0.5 } })
      fire(0.2, { spread: 60, origin: { x: 0.1, y: 0.5 } })
      fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8, origin: { x: 0.1, y: 0.5 } })
      fire(0.25, { spread: 26, startVelocity: 55, origin: { x: 0.9, y: 0.5 } })
      fire(0.2, { spread: 60, origin: { x: 0.9, y: 0.5 } })
      fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8, origin: { x: 0.9, y: 0.5 } })
    }

    const base = winnerDelay * 1000
    const t1 = setTimeout(shoot, base)
    const t2 = setTimeout(shoot, base + 1400)
    const t3 = setTimeout(shoot, base + 2900)

    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
      confetti.reset()
    }
  }, [winner])

  return (
    <motion.div
      style={{ ...overlayStyle, background: 'rgba(5,10,25,0.97)', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, overflow: 'hidden' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* スポットライト（優勝表示と同タイミング） */}
      {winner && (
        <motion.div
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1.4 }}
          transition={{ delay: winnerDelay, duration: 1.2, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 600,
            height: 600,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${winner.color}44 0%, ${winner.color}22 30%, transparent 70%)`,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />
      )}

      {/* 優勝チーム：最後に大きく登場（1位 = delay最大） */}
      {winner && (
        <motion.div
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: winnerDelay, type: 'spring', stiffness: 180, damping: 14 }}
          style={{ textAlign: 'center', position: 'relative', zIndex: 1 }}
        >
          <motion.div
            animate={{ rotate: [-5, 5, -5, 5, 0] }}
            transition={{ delay: winnerDelay + 0.4, duration: 0.6 }}
            style={{ fontSize: 80, marginBottom: 12 }}
          >
            🏆
          </motion.div>
          <div style={{ fontSize: 18, color: 'rgba(255,255,255,0.6)', marginBottom: 8, letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            優勝
          </div>
          <div style={{
            fontSize: 60,
            fontWeight: 900,
            background: `linear-gradient(135deg, #ffd700, #ffaa00, ${winner.color}, #ffd700)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            textShadow: 'none',
            lineHeight: 1.1,
            marginBottom: 12,
          }}>
            {winner.teamName}
          </div>
          <div style={{ fontSize: 40, fontWeight: 800, color: '#fff' }}>
            {winner.score}pt
          </div>
        </motion.div>
      )}

      {/* 2位以下：rank昇順（2位が上）でレイアウト、下位ほど早く出現 */}
      <div style={{ width: '100%', maxWidth: 540, position: 'relative', zIndex: 1 }}>
        {others.map((team, i) => {
          // i=0が2位、i=末尾が最下位
          // delay: 最下位(i=末尾)→早い(0), 2位(i=0)→遅い
          const delay = (others.length - 1 - i) * 0.25
          return (
            <motion.div
              key={team.teamId}
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay, type: 'spring', stiffness: 180, damping: 22 }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 20px',
                marginBottom: 8,
                background: 'rgba(30,41,59,0.8)',
                borderRadius: 10,
                borderLeft: `3px solid ${team.color}`,
              }}
            >
              <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-muted)', width: 40 }}>
                {team.rank}位
              </span>
              <span style={{ flex: 1, fontSize: 18, fontWeight: 700 }}>{team.teamName}</span>
              <span style={{ fontSize: 18, fontWeight: 800 }}>{team.score}pt</span>
            </motion.div>
          )
        })}
      </div>
    </motion.div>
  )
}

// ---- LeaderboardRow: フラッシュ + カウントアップ + ダイナミック入れ替え ----

function LeaderboardRow({
  team,
  prevScore,
  prevRank,
  rowRef,
}: {
  team: LeaderboardTeam
  prevScore?: number
  prevRank?: number
  rowRef?: (el: HTMLDivElement | null) => void
}) {
  const gained = prevScore !== undefined && team.score > prevScore
  const rankDelta = prevRank !== undefined ? prevRank - team.rank : 0
  const gain = gained ? team.score - (prevScore ?? team.score) : 0

  return (
    <motion.div
      ref={rowRef}
      layout
      layoutId={team.teamId}
      initial={{ opacity: 0, y: 20 }}
      animate={{
        opacity: 1,
        y: 0,
        scale: gained ? [1, 1.03, 1] : 1,
      }}
      transition={{
        layout: { type: 'spring', stiffness: 200, damping: 22, duration: 0.6 },
        scale: { duration: 0.5, times: [0, 0.4, 1] },
        default: { type: 'spring', stiffness: 300, damping: 30 },
      }}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        padding: '18px 24px',
        background: 'var(--surface)',
        borderRadius: 12,
        borderLeft: `5px solid ${team.color}`,
        marginBottom: 10,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* フラッシュ背景 */}
      {gained && (
        <motion.div
          initial={{ opacity: 0.35 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.9 }}
          style={{
            position: 'absolute',
            inset: 0,
            background: `${team.color}33`,
            pointerEvents: 'none',
            borderRadius: 12,
          }}
        />
      )}

      {/* 順位 */}
      <div style={{ width: 56, textAlign: 'center', flexShrink: 0 }}>
        <motion.span
          key={team.rank}
          initial={{ scale: rankDelta !== 0 ? 1.5 : 1, color: rankDelta > 0 ? '#22c55e' : rankDelta < 0 ? '#ef4444' : team.color }}
          animate={{ scale: 1, color: team.color }}
          transition={{ duration: 0.5 }}
          style={{ fontSize: 32, fontWeight: 900, display: 'block' }}
        >
          {team.rank}
        </motion.span>
      </div>

      {/* チーム名 + 進捗 */}
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 26, fontWeight: 800 }}>{team.teamName}</div>
        <div style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 2 }}>
          {team.completedGames}ゲーム完了
        </div>
      </div>

      {/* 順位変動 + gain */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, minWidth: 56 }}>
        <AnimatePresence>
          {rankDelta !== 0 && (
            <motion.div
              key={`delta-${team.rank}`}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 3, exit: { duration: 0.3 } }}
              style={{ fontSize: 16, fontWeight: 800, color: rankDelta > 0 ? '#22c55e' : '#ef4444' }}
            >
              {rankDelta > 0 ? `▲${rankDelta}` : `▼${Math.abs(rankDelta)}`}
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {gain > 0 && (
            <motion.div
              key={`gain-${team.score}`}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 1.5, exit: { duration: 0.3 } }}
              style={{ fontSize: 14, fontWeight: 800, color: '#22c55e' }}
            >
              +{gain}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* スコア（カウントアップ） */}
      <div style={{ fontSize: 36, fontWeight: 900, minWidth: 100, textAlign: 'right', flexShrink: 0 }}>
        <AnimatedScore value={team.score} />
        <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-muted)' }}>pt</span>
      </div>
    </motion.div>
  )
}

// ---- FloatingPoint: +Npt が画面上部からチーム行へ飛ぶ ----

function FloatingPoints({
  entries,
  rowRefs,
  onDone,
}: {
  entries: FloatingEntry[]
  rowRefs: React.MutableRefObject<Map<string, HTMLDivElement>>
  onDone: (id: string) => void
}) {
  return (
    <>
      {entries.map((entry) => {
        const el = rowRefs.current.get(entry.teamId)
        const rect = el?.getBoundingClientRect()
        const targetY = rect ? rect.top + rect.height / 2 : window.innerHeight / 2
        const targetX = rect ? rect.right - 120 : window.innerWidth / 2

        return (
          <motion.div
            key={entry.id}
            initial={{ opacity: 1, x: window.innerWidth / 2, y: 0, scale: 1.4 }}
            animate={{ x: targetX, y: targetY, scale: 0.9, opacity: [1, 1, 0] }}
            transition={{ duration: 0.9, ease: 'easeIn', opacity: { times: [0, 0.7, 1], duration: 1.1 } }}
            onAnimationComplete={() => onDone(entry.id)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              pointerEvents: 'none',
              zIndex: 200,
              fontSize: 28,
              fontWeight: 900,
              color: '#22c55e',
              textShadow: '0 0 20px #22c55e, 0 2px 8px rgba(0,0,0,0.6)',
              whiteSpace: 'nowrap',
            }}
          >
            +{entry.gain}pt
          </motion.div>
        )
      })}
    </>
  )
}

// ---- EventLogPanel ----

function EventLogPanel({ logs }: { logs: LeaderboardData['logs'] }) {
  return (
    <div style={logPanelStyle}>
      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        ログ
      </div>
      <AnimatePresence initial={false}>
        {logs.slice(0, 10).map((log) => (
          <motion.div
            key={`${log.teamName}-${log.createdAt}`}
            initial={{ opacity: 0, x: 20, height: 0 }}
            animate={{ opacity: 1, x: 0, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            style={{ fontSize: 14, padding: '6px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', gap: 8, overflow: 'hidden' }}
          >
            <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>{log.gameName}</span>
            <span style={{ fontWeight: 700, flex: 1, textAlign: 'center' }}>{log.teamName}</span>
            <span style={{ color: '#22c55e', fontWeight: 800, flexShrink: 0 }}>+{log.point}pt</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

// ---- Phase label ----

const PHASE_LABELS: Record<Phase, string> = {
  waiting: '開始前',
  live: '進行中',
  mid_result: '中間発表',
  final_battle: '最終戦',
  final_result: '最終結果',
}

// ---- Main page ----

export default function DisplayPage() {
  const eventId = getEventId()
  const { data } = useLeaderboard(eventId)

  const prevTeamsRef = useRef<LeaderboardTeam[]>([])
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const [floatingEntries, setFloatingEntries] = useState<FloatingEntry[]>([])

  const phase = data?.phase
  const teams = data?.teams ?? []
  const logs = data?.logs ?? []

  // 差分検知 → フローティングポイント生成
  useEffect(() => {
    if (teams.length === 0 || prevTeamsRef.current.length === 0) return
    const newEntries: FloatingEntry[] = []
    for (const team of teams) {
      const prev = prevTeamsRef.current.find((t) => t.teamId === team.teamId)
      if (prev && team.score > prev.score) {
        newEntries.push({
          id: `${team.teamId}-${Date.now()}`,
          teamId: team.teamId,
          gain: team.score - prev.score,
          targetY: 0,
        })
      }
    }
    if (newEntries.length > 0) {
      setFloatingEntries((prev) => [...prev, ...newEntries])
    }
  }, [teams])

  const prevScoreMap = Object.fromEntries(prevTeamsRef.current.map((t) => [t.teamId, t.score]))
  const prevRankMap = Object.fromEntries(prevTeamsRef.current.map((t) => [t.teamId, t.rank]))

  if (teams.length > 0) {
    prevTeamsRef.current = teams
  }

  const removeFloating = (id: string) => {
    setFloatingEntries((prev) => prev.filter((e) => e.id !== id))
  }

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={headerStyle}>
        <h1 style={{ fontSize: 24, fontWeight: 800 }}>五反田フレンドパーク</h1>
        {phase && (
          <span style={{ fontSize: 14, fontWeight: 700, padding: '4px 12px', borderRadius: 20, background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--accent)' }}>
            {PHASE_LABELS[phase]}
          </span>
        )}
      </header>

      {/* Main content */}
      <div style={{ display: 'flex', flex: 1, gap: 0 }}>
        <main style={{ flex: 1, padding: '24px 32px' }}>
          {!data && (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: 60 }}>
              {eventId ? '読み込み中...' : 'eventIdが設定されていません'}
            </p>
          )}
          <LayoutGroup>
            {teams.map((team) => (
              <LeaderboardRow
                key={team.teamId}
                team={team}
                prevScore={prevScoreMap[team.teamId]}
                prevRank={prevRankMap[team.teamId]}
                rowRef={(el) => {
                  if (el) rowRefs.current.set(team.teamId, el)
                  else rowRefs.current.delete(team.teamId)
                }}
              />
            ))}
          </LayoutGroup>
        </main>

        {(phase === 'live' || phase === 'final_battle') && logs.length > 0 && (
          <aside style={{ width: 260, borderLeft: '1px solid var(--border)', padding: '24px 20px' }}>
            <EventLogPanel logs={logs} />
          </aside>
        )}
      </div>

      {/* Floating points */}
      <FloatingPoints entries={floatingEntries} rowRefs={rowRefs} onDone={removeFloating} />

      {/* Phase overlays */}
      <AnimatePresence>
        {phase === 'waiting' && <WaitingOverlay key="waiting" />}
        {phase === 'mid_result' && <MidResultOverlay key="mid_result" teams={teams} />}
        {phase === 'final_result' && <FinalResultOverlay key="final_result" teams={teams} />}
      </AnimatePresence>
    </div>
  )
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(15,23,42,0.95)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 50,
  padding: 32,
}

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '16px 32px',
  borderBottom: '1px solid var(--border)',
  background: 'var(--surface)',
}

const logPanelStyle: React.CSSProperties = {
  position: 'sticky',
  top: 24,
}
