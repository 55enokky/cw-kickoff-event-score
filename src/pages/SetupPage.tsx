import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSetupEvent } from '../hooks/useSetupEvent'
import Toast from '../components/ui/Toast'

const DEFAULT_GAMES = [
  { name: 'ゲーム1', isFinal: false },
  { name: 'ゲーム2', isFinal: false },
  { name: 'ゲーム3', isFinal: false },
  { name: 'ゲーム4', isFinal: false },
  { name: 'ゲーム5', isFinal: false },
  { name: '最終戦', isFinal: true },
]

export default function SetupPage() {
  const navigate = useNavigate()
  const { mutateAsync, isPending } = useSetupEvent()

  const [teamCount, setTeamCount] = useState(6)
  const [eventName, setEventName] = useState('社内イベント')
  const [games, setGames] = useState(DEFAULT_GAMES)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)

  const updateGameName = (i: number, name: string) => {
    setGames((prev) => prev.map((g, idx) => (idx === i ? { ...g, name } : g)))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (teamCount < 2 || teamCount > 8) {
      setToast({ msg: 'チーム数は2〜8で入力してください', type: 'error' })
      return
    }
    try {
      const { eventId } = await mutateAsync({ teamCount, eventName, games })
      setToast({ msg: 'イベントを作成しました', type: 'success' })
      setTimeout(() => navigate(`/control?eventId=${eventId}`), 800)
    } catch (err) {
      setToast({ msg: '作成に失敗しました', type: 'error' })
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <h1 style={styles.heading}>イベント初期設定</h1>
        <form onSubmit={handleSubmit} style={styles.form}>
          <section style={styles.section}>
            <label style={styles.label}>イベント名</label>
            <input
              style={styles.input}
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              required
            />
          </section>

          <section style={styles.section}>
            <label style={styles.label}>チーム数（2〜8）</label>
            <input
              style={styles.input}
              type="number"
              min={2}
              max={8}
              value={teamCount}
              onChange={(e) => setTeamCount(Number(e.target.value))}
              required
            />
            <p style={styles.hint}>
              チーム名は自動生成されます（チームA〜{['A','B','C','D','E','F','G','H'][teamCount - 1]}）
            </p>
          </section>

          <section style={styles.section}>
            <label style={styles.label}>ゲーム名</label>
            <div style={styles.gameList}>
              {games.map((g, i) => (
                <div key={i} style={styles.gameRow}>
                  <span style={styles.gameIndex}>{i + 1}</span>
                  <input
                    style={styles.input}
                    value={g.name}
                    onChange={(e) => updateGameName(i, e.target.value)}
                    required
                  />
                  {g.isFinal && <span style={styles.finalBadge}>最終戦</span>}
                </div>
              ))}
            </div>
          </section>

          <button type="submit" disabled={isPending} style={styles.button}>
            {isPending ? '作成中...' : 'イベントを開始する'}
          </button>
        </form>
      </div>
      {toast && (
        <Toast
          message={toast.msg}
          type={toast.type}
          onClose={() => setToast(null)}
        />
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
    padding: '40px 16px',
  },
  container: {
    width: '100%',
    maxWidth: 480,
    display: 'flex',
    flexDirection: 'column',
    gap: 32,
  },
  heading: {
    fontSize: 24,
    fontWeight: 800,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 24,
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: 600,
    color: 'var(--text-muted)',
  },
  input: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    padding: '10px 14px',
    color: 'var(--text)',
    fontSize: 16,
    width: '100%',
  },
  hint: {
    fontSize: 13,
    color: 'var(--text-muted)',
  },
  gameList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  gameRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  gameIndex: {
    width: 24,
    flexShrink: 0,
    color: 'var(--text-muted)',
    fontSize: 14,
    textAlign: 'center',
  },
  finalBadge: {
    background: 'var(--warning)',
    color: '#000',
    padding: '2px 8px',
    borderRadius: 4,
    fontSize: 12,
    fontWeight: 700,
    flexShrink: 0,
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
    marginTop: 8,
  },
}
