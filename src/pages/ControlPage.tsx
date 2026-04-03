import { useState } from 'react'
import { getEventId } from '../lib/eventId'
import { useAppState, useUpdatePhase } from '../hooks/useAppState'
import { useGames } from '../hooks/useGames'
import { useTeams } from '../hooks/useTeams'
import { useGameScoreStatus } from '../hooks/useGameScoreStatus'
import { usePublishFinal } from '../hooks/usePublishFinal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import Toast from '../components/ui/Toast'
import type { Phase } from '../types'

const PHASE_LABELS: Record<Phase, string> = {
  waiting: '開始前',
  live: '進行中',
  mid_result: '中間発表',
  final_battle: '最終戦',
  final_result: '最終結果',
}

const TRANSITIONS: { from: Phase; to: Phase; label: string; danger?: boolean }[] = [
  { from: 'waiting', to: 'live', label: '開始する' },
  { from: 'live', to: 'mid_result', label: '中間発表へ' },
  { from: 'mid_result', to: 'final_battle', label: '最終戦へ' },
  { from: 'final_battle', to: 'final_result', label: '最終結果を公開', danger: true },
]

function ScoreStatusForGame({ eventId, gameId }: { eventId: string; gameId: string }) {
  const { data } = useGameScoreStatus(eventId, gameId)
  if (!data) return null
  const registered = data.items.filter((it) => it.isRegistered).length
  const total = data.items.length
  const allDone = registered === total
  return (
    <span
      style={{
        fontSize: 13,
        color: allDone ? 'var(--success)' : 'var(--warning)',
      }}
    >
      {registered}/{total}
    </span>
  )
}

export default function ControlPage() {
  const eventId = getEventId()
  const { data: appState, isLoading } = useAppState(eventId)
  const { mutateAsync: updatePhase, isPending: phaseUpdating } = useUpdatePhase(eventId)
  const { mutateAsync: publishFinal, isPending: publishing } = usePublishFinal(eventId)
  const { data: games } = useGames(eventId)
  const { data: teams } = useTeams(eventId)

  const [pendingPhase, setPendingPhase] = useState<Phase | null>(null)
  const [showPublishConfirm, setShowPublishConfirm] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)

  if (!eventId) {
    return (
      <div style={styles.page}>
        <p style={{ color: 'var(--text-muted)' }}>
          イベントが設定されていません。<a href="/setup">セットアップ</a>へ
        </p>
      </div>
    )
  }

  const phase = appState?.phase

  const handlePhaseChange = async () => {
    if (!pendingPhase) return
    try {
      await updatePhase(pendingPhase)
      setToast({ msg: `フェーズを「${PHASE_LABELS[pendingPhase]}」に変更しました`, type: 'success' })
    } catch (err) {
      setToast({ msg: '変更に失敗しました', type: 'error' })
    }
    setPendingPhase(null)
  }

  const handlePublish = async () => {
    setShowPublishConfirm(false)
    try {
      await publishFinal()
      await updatePhase('final_result')
      setToast({ msg: '最終戦スコアを公開しました', type: 'success' })
    } catch {
      setToast({ msg: '公開に失敗しました', type: 'error' })
    }
  }

  const validTransition = TRANSITIONS.find((t) => t.from === phase)

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <h1 style={styles.heading}>フェーズ管理</h1>

        {/* Current Phase */}
        <div style={styles.phaseCard}>
          <span style={styles.phaseLabel}>現在のフェーズ</span>
          <span style={styles.phaseValue}>
            {isLoading ? '...' : phase ? PHASE_LABELS[phase] : '—'}
          </span>
        </div>

        {/* Phase Transition Button */}
        {phase && phase !== 'final_battle' && phase !== 'final_result' && validTransition && (
          <button
            style={styles.actionButton}
            onClick={() => setPendingPhase(validTransition.to)}
            disabled={phaseUpdating}
          >
            {validTransition.label}
          </button>
        )}

        {/* Final Publish Button */}
        {phase === 'final_battle' && (
          <div style={styles.finalSection}>
            <p style={styles.finalNote}>
              最終戦のスコアをすべて入力したら、一括公開してください。
            </p>
            <button
              style={{ ...styles.actionButton, background: 'var(--danger)' }}
              onClick={() => setShowPublishConfirm(true)}
              disabled={publishing}
            >
              {publishing ? '公開中...' : '最終戦スコアを公開する'}
            </button>
          </div>
        )}

        {/* Score Status Table */}
        {games && teams && (
          <section style={styles.section}>
            <label style={styles.sectionLabel}>スコア登録状況</label>
            <div style={styles.table}>
              <div style={styles.tableHead}>
                <span>ゲーム</span>
                <span>登録</span>
              </div>
              {games.map((g) => (
                <div key={g.id} style={styles.tableRow}>
                  <span>
                    {g.name}
                    {g.isFinal && <span style={styles.finalBadge}>最終戦</span>}
                  </span>
                  <ScoreStatusForGame eventId={eventId} gameId={g.id} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* URL Share */}
        <section style={styles.section}>
          <label style={styles.sectionLabel}>URL共有</label>
          <div style={styles.urlList}>
            {[
              { label: 'スコア入力', path: '/input' },
              { label: '表示画面', path: '/display' },
              { label: '管理画面', path: '/control' },
            ].map(({ label, path }) => {
              const url = `${window.location.origin}${path}?eventId=${eventId}`
              return (
                <div key={path} style={styles.urlRow}>
                  <span style={styles.urlLabel}>{label}</span>
                  <span style={styles.urlText}>{url}</span>
                  <button
                    style={styles.copyButton}
                    onClick={() => {
                      navigator.clipboard.writeText(url)
                      setToast({ msg: `${label}のURLをコピーしました`, type: 'success' })
                    }}
                  >
                    コピー
                  </button>
                </div>
              )
            })}
          </div>
        </section>

        {/* Nav Links */}
        <div style={styles.navLinks}>
          <a href="/input" style={styles.navLink}>スコア入力</a>
          <a href="/display" style={styles.navLink}>表示画面</a>
          <a href="/setup" style={styles.navLink}>再セットアップ</a>
        </div>
      </div>

      {pendingPhase && (
        <ConfirmDialog
          title="フェーズ変更"
          message={`フェーズを「${PHASE_LABELS[pendingPhase]}」に変更します`}
          confirmLabel="変更する"
          onConfirm={handlePhaseChange}
          onCancel={() => setPendingPhase(null)}
        />
      )}

      {showPublishConfirm && (
        <ConfirmDialog
          title="最終戦スコアの公開"
          message="最終戦のスコアをすべて公開し、最終結果フェーズに移行します。\n取り消しはできません。"
          confirmLabel="公開する"
          onConfirm={handlePublish}
          onCancel={() => setShowPublishConfirm(false)}
          danger
        />
      )}

      {toast && (
        <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />
      )}
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100dvh',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'center',
    padding: '32px 16px',
  },
  container: {
    width: '100%',
    maxWidth: 480,
    display: 'flex',
    flexDirection: 'column',
    gap: 24,
  },
  heading: {
    fontSize: 22,
    fontWeight: 800,
  },
  phaseCard: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 12,
    padding: '20px 24px',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  phaseLabel: {
    fontSize: 13,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    fontWeight: 600,
  },
  phaseValue: {
    fontSize: 28,
    fontWeight: 800,
    color: 'var(--accent)',
  },
  actionButton: {
    background: 'var(--accent)',
    color: '#fff',
    border: 'none',
    borderRadius: 10,
    padding: '14px 0',
    fontSize: 16,
    fontWeight: 700,
    width: '100%',
    cursor: 'pointer',
  },
  finalSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  finalNote: {
    fontSize: 14,
    color: 'var(--text-muted)',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  table: {
    display: 'flex',
    flexDirection: 'column',
    border: '1px solid var(--border)',
    borderRadius: 10,
    overflow: 'hidden',
  },
  tableHead: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '10px 16px',
    background: 'var(--surface)',
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--text-muted)',
    borderBottom: '1px solid var(--border)',
  },
  tableRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 16px',
    fontSize: 15,
    borderBottom: '1px solid var(--border)',
  },
  finalBadge: {
    marginLeft: 8,
    background: 'var(--warning)',
    color: '#000',
    padding: '2px 6px',
    borderRadius: 4,
    fontSize: 11,
    fontWeight: 700,
  },
  urlList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  urlRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '10px 14px',
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 8,
  },
  urlLabel: {
    fontSize: 13,
    fontWeight: 700,
    flexShrink: 0,
    width: 72,
  },
  urlText: {
    flex: 1,
    fontSize: 12,
    color: 'var(--text-muted)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  copyButton: {
    flexShrink: 0,
    background: 'var(--accent)',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    padding: '5px 12px',
    fontSize: 12,
    fontWeight: 700,
    cursor: 'pointer',
  },
  navLinks: {
    display: 'flex',
    gap: 16,
    flexWrap: 'wrap',
  },
  navLink: {
    color: 'var(--accent)',
    fontSize: 14,
    textDecoration: 'underline',
  },
}
