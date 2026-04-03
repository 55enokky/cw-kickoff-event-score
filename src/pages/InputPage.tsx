import { useState, useEffect } from 'react'
import { getEventId } from '../lib/eventId'
import { useAppState } from '../hooks/useAppState'
import { useGames } from '../hooks/useGames'
import { useTeams } from '../hooks/useTeams'
import { useGameScoreStatus } from '../hooks/useGameScoreStatus'
import { useRecentScores } from '../hooks/useRecentScores'
import { useUpsertScore } from '../hooks/useUpsertScore'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import Toast from '../components/ui/Toast'

const GAME_KEY = 'selectedGameId'

export default function InputPage() {
  const eventId = getEventId()
  const { data: appState } = useAppState(eventId)
  const { data: games } = useGames(eventId)
  const { data: teams } = useTeams(eventId)

  const [gameId, setGameId] = useState<string>(() => localStorage.getItem(GAME_KEY) ?? '')
  const [teamId, setTeamId] = useState('')
  const [pointStr, setPointStr] = useState('')
  const [showConfirm, setShowConfirm] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)

  const { data: scoreStatus } = useGameScoreStatus(eventId, gameId || null)
  const { data: recentScores } = useRecentScores(eventId, gameId || null)
  const { mutateAsync: upsert, isPending } = useUpsertScore()

  // Default to first game on load
  useEffect(() => {
    if (games && games.length > 0 && !gameId) {
      const first = games[0].id
      setGameId(first)
      localStorage.setItem(GAME_KEY, first)
    }
  }, [games, gameId])

  const handleGameChange = (id: string) => {
    setGameId(id)
    localStorage.setItem(GAME_KEY, id)
    setTeamId('')
    setPointStr('')
  }

  const existingScore = scoreStatus?.items.find((it) => it.teamId === teamId)
  const selectedGame = games?.find((g) => g.id === gameId)
  const selectedTeam = teams?.find((t) => t.id === teamId)
  const point = pointStr !== '' ? parseInt(pointStr, 10) : null

  const handleSubmitIntent = (e: React.FormEvent) => {
    e.preventDefault()
    if (!teamId || point === null) return
    setShowConfirm(true)
  }

  const handleConfirm = async () => {
    if (!eventId || !gameId || !teamId || point === null) return
    setShowConfirm(false)
    try {
      await upsert({ eventId, gameId, teamId, point })
      setToast({ msg: '登録しました', type: 'success' })
      setPointStr('')
    } catch (err) {
      const msg = err instanceof Error ? err.message : '登録に失敗しました'
      setToast({ msg, type: 'error' })
    }
  }

  const confirmMessage = existingScore?.isRegistered
    ? `${selectedTeam?.name} の得点を\n${existingScore.point}pt → ${point}pt に変更します`
    : `${selectedTeam?.name} に ${point}pt を登録します`

  if (!eventId) {
    return (
      <div style={styles.page}>
        <p style={{ color: 'var(--text-muted)' }}>
          イベントが設定されていません。<a href="/setup">セットアップ</a>へ
        </p>
      </div>
    )
  }

  if (appState?.phase === 'waiting') {
    return (
      <div style={styles.page}>
        <div style={styles.container}>
          <h1 style={styles.heading}>スコア入力</h1>
          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: '32px 24px',
            textAlign: 'center',
          }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>⏳</div>
            <p style={{ fontSize: 18, fontWeight: 700 }}>イベント開始前です</p>
            <p style={{ color: 'var(--text-muted)', marginTop: 8, fontSize: 14 }}>
              管理画面からイベントを開始してください
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <h1 style={styles.heading}>スコア入力</h1>

        {/* Game Selector */}
        <section style={styles.section}>
          <label style={styles.label}>ゲーム選択</label>
          <select
            style={styles.select}
            value={gameId}
            onChange={(e) => handleGameChange(e.target.value)}
          >
            {games?.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}{g.isFinal ? '（最終戦）' : ''}
              </option>
            ))}
          </select>
        </section>

        {/* Registration Status */}
        {scoreStatus && (
          <section style={styles.section}>
            <label style={styles.label}>登録状況</label>
            <div style={styles.statusRow}>
              {scoreStatus.items.map((it) => {
                const team = teams?.find((t) => t.id === it.teamId)
                return (
                  <div
                    key={it.teamId}
                    style={{
                      ...styles.statusBadge,
                      borderColor: team?.color ?? 'var(--border)',
                      opacity: it.isRegistered ? 1 : 0.4,
                    }}
                  >
                    <span style={{ color: team?.color }}>
                      {it.teamName.replace('チーム', '')}
                    </span>
                    <span>{it.isRegistered ? '✓' : '–'}</span>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* Score Entry Form */}
        <form onSubmit={handleSubmitIntent} style={styles.form}>
          <section style={styles.section}>
            <label style={styles.label}>チーム</label>
            <select
              style={styles.select}
              value={teamId}
              onChange={(e) => setTeamId(e.target.value)}
              required
            >
              <option value="">選択してください</option>
              {teams?.map((t) => {
                const status = scoreStatus?.items.find((it) => it.teamId === t.id)
                return (
                  <option key={t.id} value={t.id}>
                    {t.name}
                    {status?.isRegistered ? ` （登録済: ${status.point}pt）` : ''}
                  </option>
                )
              })}
            </select>
          </section>

          {existingScore?.isRegistered && (
            <div style={styles.warningBox}>
              再登録: 現在の得点は {existingScore.point}pt です
            </div>
          )}

          <section style={styles.section}>
            <label style={styles.label}>得点</label>
            <input
              style={styles.input}
              type="number"
              inputMode="numeric"
              value={pointStr}
              onChange={(e) => setPointStr(e.target.value)}
              placeholder="0"
              required
            />
          </section>

          {selectedGame?.isFinal && (
            <div style={styles.finalWarning}>
              最終戦のスコアは即時反映されません。管理画面から一括公開してください。
            </div>
          )}

          <button
            type="submit"
            disabled={isPending || !teamId || pointStr === ''}
            style={{
              ...styles.button,
              opacity: isPending || !teamId || pointStr === '' ? 0.5 : 1,
            }}
          >
            {isPending ? '送信中...' : '登録する'}
          </button>
        </form>

        {/* Recent Scores */}
        {recentScores && recentScores.length > 0 && (
          <section style={styles.section}>
            <label style={styles.label}>直近の登録</label>
            <div style={styles.recentList}>
              {recentScores.map((item, i) => (
                <div key={i} style={styles.recentItem}>
                  <span style={styles.recentTeam}>{item.teamName}</span>
                  <span style={styles.recentPoint}>{item.point}pt</span>
                  <span style={styles.recentTime}>
                    {new Date(item.updatedAt).toLocaleTimeString('ja-JP', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {showConfirm && (
        <ConfirmDialog
          title={existingScore?.isRegistered ? '再登録の確認' : '登録の確認'}
          message={confirmMessage}
          confirmLabel="登録する"
          onConfirm={handleConfirm}
          onCancel={() => setShowConfirm(false)}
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
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  select: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    padding: '10px 14px',
    color: 'var(--text)',
    fontSize: 16,
    width: '100%',
  },
  input: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    padding: '10px 14px',
    color: 'var(--text)',
    fontSize: 32,
    fontWeight: 700,
    width: '100%',
    textAlign: 'center',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  button: {
    background: 'var(--accent)',
    color: '#fff',
    border: 'none',
    borderRadius: 10,
    padding: '14px 0',
    fontSize: 16,
    fontWeight: 700,
    width: '100%',
  },
  warningBox: {
    background: 'rgba(239,68,68,0.12)',
    border: '1px solid var(--danger)',
    borderRadius: 8,
    padding: '10px 14px',
    fontSize: 14,
    color: 'var(--danger)',
  },
  finalWarning: {
    background: 'rgba(245,158,11,0.12)',
    border: '1px solid var(--warning)',
    borderRadius: 8,
    padding: '10px 14px',
    fontSize: 13,
    color: 'var(--warning)',
  },
  statusRow: {
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap',
  },
  statusBadge: {
    border: '2px solid',
    borderRadius: 8,
    padding: '4px 10px',
    fontSize: 14,
    fontWeight: 700,
    display: 'flex',
    gap: 4,
    alignItems: 'center',
  },
  recentList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  recentItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '8px 12px',
    background: 'var(--surface)',
    borderRadius: 8,
  },
  recentTeam: {
    flex: 1,
    fontWeight: 600,
  },
  recentPoint: {
    fontWeight: 700,
    color: 'var(--success)',
  },
  recentTime: {
    fontSize: 13,
    color: 'var(--text-muted)',
  },
}
