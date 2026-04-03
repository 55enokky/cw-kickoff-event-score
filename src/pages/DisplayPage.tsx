import { useRef } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import { getEventId } from '../lib/eventId'
import { useLeaderboard } from '../hooks/useLeaderboard'
import type { LeaderboardData, LeaderboardTeam, Phase } from '../types'

// ---- Phase overlays ----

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

function MidResultOverlay({ teams }: { teams: LeaderboardTeam[] }) {
  const sorted = [...teams].sort((a, b) => b.rank - a.rank) // reverse: lowest rank first for reveal
  return (
    <motion.div
      style={{ ...overlayStyle, background: 'rgba(15,23,42,0.97)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div style={{ width: '100%', maxWidth: 600 }}>
        <h2 style={{ fontSize: 36, fontWeight: 800, textAlign: 'center', marginBottom: 32 }}>
          中間発表
        </h2>
        {sorted.map((team, i) => (
          <motion.div
            key={team.teamId}
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.25, type: 'spring', stiffness: 200, damping: 20 }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              padding: '16px 24px',
              marginBottom: 12,
              background: 'var(--surface)',
              borderRadius: 12,
              borderLeft: `4px solid ${team.color}`,
            }}
          >
            <span style={{ fontSize: 28, fontWeight: 800, color: team.color, width: 48 }}>
              {team.rank}位
            </span>
            <span style={{ flex: 1, fontSize: 22, fontWeight: 700 }}>{team.teamName}</span>
            <span style={{ fontSize: 24, fontWeight: 800 }}>{team.score}pt</span>
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}

function FinalResultOverlay({ teams }: { teams: LeaderboardTeam[] }) {
  const winner = teams[0]
  return (
    <motion.div
      style={{ ...overlayStyle, background: 'rgba(15,23,42,0.98)', flexDirection: 'column', gap: 32 }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {winner && (
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, type: 'spring', stiffness: 200, damping: 15 }}
          style={{ textAlign: 'center' }}
        >
          <div style={{ fontSize: 72, marginBottom: 8 }}>🏆</div>
          <div style={{ fontSize: 20, color: 'rgba(255,255,255,0.7)', marginBottom: 8 }}>優勝</div>
          <div style={{ fontSize: 52, fontWeight: 900, color: winner.color }}>{winner.teamName}</div>
          <div style={{ fontSize: 36, fontWeight: 800, marginTop: 8 }}>{winner.score}pt</div>
        </motion.div>
      )}
      <div style={{ width: '100%', maxWidth: 540 }}>
        {teams.slice(1).map((team, i) => (
          <motion.div
            key={team.teamId}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2 + i * 0.12 }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '12px 20px',
              marginBottom: 8,
              background: 'var(--surface)',
              borderRadius: 10,
              borderLeft: `3px solid ${team.color}`,
            }}
          >
            <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-muted)', width: 36 }}>
              {team.rank}位
            </span>
            <span style={{ flex: 1, fontSize: 18, fontWeight: 700 }}>{team.teamName}</span>
            <span style={{ fontSize: 18, fontWeight: 800 }}>{team.score}pt</span>
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}

// ---- Leaderboard row ----

function LeaderboardRow({ team, prevRank }: { team: LeaderboardTeam; prevRank?: number }) {
  const delta = prevRank !== undefined ? prevRank - team.rank : 0
  return (
    <motion.div
      layout
      layoutId={team.teamId}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        padding: '18px 24px',
        background: 'var(--surface)',
        borderRadius: 12,
        borderLeft: `5px solid ${team.color}`,
        marginBottom: 10,
      }}
    >
      {/* Rank */}
      <div style={{ width: 56, textAlign: 'center' }}>
        <span style={{ fontSize: 32, fontWeight: 900, color: team.color }}>
          {team.rank}
        </span>
      </div>

      {/* Team name + completed games */}
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 26, fontWeight: 800 }}>{team.teamName}</div>
        <div style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 2 }}>
          {team.completedGames}ゲーム完了
        </div>
      </div>

      {/* Rank delta */}
      {delta !== 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{ fontSize: 18, fontWeight: 700, color: delta > 0 ? 'var(--success)' : 'var(--danger)' }}
        >
          {delta > 0 ? `▲${delta}` : `▼${Math.abs(delta)}`}
        </motion.div>
      )}

      {/* Score */}
      <div style={{ fontSize: 36, fontWeight: 900, minWidth: 80, textAlign: 'right' }}>
        {team.score}
        <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-muted)' }}>pt</span>
      </div>
    </motion.div>
  )
}

// ---- Event log ----

function EventLogPanel({ logs }: { logs: LeaderboardData['logs'] }) {
  return (
    <div style={logPanelStyle}>
      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        ログ
      </div>
      {logs.slice(0, 10).map((log, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          style={{ fontSize: 14, padding: '6px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', gap: 8 }}
        >
          <span style={{ color: 'var(--text-muted)' }}>{log.gameName}</span>
          <span style={{ fontWeight: 700 }}>{log.teamName}</span>
          <span style={{ color: 'var(--success)', fontWeight: 800 }}>+{log.point}pt</span>
        </motion.div>
      ))}
    </div>
  )
}

// ---- Phase badge ----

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

  const phase = data?.phase
  const teams = data?.teams ?? []
  const logs = data?.logs ?? []

  const prevRankMap = Object.fromEntries(
    prevTeamsRef.current.map((t) => [t.teamId, t.rank])
  )
  if (teams.length > 0) {
    prevTeamsRef.current = teams
  }

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={headerStyle}>
        <h1 style={{ fontSize: 24, fontWeight: 800 }}>イベントスコア</h1>
        {phase && (
          <span
            style={{
              fontSize: 14,
              fontWeight: 700,
              padding: '4px 12px',
              borderRadius: 20,
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              color: 'var(--accent)',
            }}
          >
            {PHASE_LABELS[phase]}
          </span>
        )}
      </header>

      {/* Main content */}
      <div style={{ display: 'flex', flex: 1, gap: 0 }}>
        {/* Leaderboard */}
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
                prevRank={prevRankMap[team.teamId]}
              />
            ))}
          </LayoutGroup>
        </main>

        {/* Event log - only in live / final_battle */}
        {(phase === 'live' || phase === 'final_battle') && logs.length > 0 && (
          <aside style={{ width: 260, borderLeft: '1px solid var(--border)', padding: '24px 20px' }}>
            <EventLogPanel logs={logs} />
          </aside>
        )}
      </div>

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
