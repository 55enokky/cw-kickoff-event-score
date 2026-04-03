import sql from './_shared/db.js'
import { json, badRequest, methodNotAllowed } from './_shared/response.js'

const TEAM_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
const TEAM_COLORS = [
  '#EF4444', // red
  '#3B82F6', // blue
  '#22C55E', // green
  '#F59E0B', // amber
  '#8B5CF6', // violet
  '#EC4899', // pink
  '#14B8A6', // teal
  '#F97316', // orange
]

export default async (req: Request) => {
  if (req.method !== 'POST') return methodNotAllowed()

  let body: { teamCount?: number; eventName?: string; games?: { name: string; isFinal: boolean }[] }
  try {
    body = await req.json()
  } catch {
    return badRequest('Invalid JSON')
  }

  const { teamCount, eventName = '社内イベント', games } = body

  if (!teamCount || teamCount < 2 || teamCount > 8) {
    return badRequest('teamCount must be between 2 and 8')
  }
  if (!games || !Array.isArray(games) || games.length === 0) {
    return badRequest('games is required')
  }

  const eventId = await sql.begin(async (tx) => {
    const [event] = await tx`
      insert into events (name) values (${eventName}) returning id
    `
    const eventId = event.id as string

    // Create teams
    const teamValues = Array.from({ length: teamCount }, (_, i) => ({
      event_id: eventId,
      name: `チーム${TEAM_LABELS[i]}`,
      color: TEAM_COLORS[i],
      sort_order: i + 1,
    }))
    await tx`insert into teams ${sql(teamValues)}`

    // Create games
    const gameValues = games.map((g, i) => ({
      event_id: eventId,
      name: g.name,
      game_order: i + 1,
      is_final: g.isFinal,
    }))
    await tx`insert into games ${sql(gameValues)}`

    // Create app_state
    await tx`
      insert into app_state (event_id, phase) values (${eventId}, 'waiting')
    `

    return eventId
  })

  return json({ eventId })
}
