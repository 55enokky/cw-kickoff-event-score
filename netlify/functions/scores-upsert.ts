import sql from './_shared/db.js'
import { json, badRequest, methodNotAllowed } from './_shared/response.js'

export default async (req: Request) => {
  if (req.method !== 'POST') return methodNotAllowed()

  let body: { eventId?: string; gameId?: string; teamId?: string; point?: number }
  try {
    body = await req.json()
  } catch {
    return badRequest('Invalid JSON')
  }

  const { eventId, gameId, teamId, point } = body
  if (!eventId || !gameId || !teamId || point === undefined) {
    return badRequest('eventId, gameId, teamId, point are required')
  }
  if (!Number.isInteger(point)) {
    return badRequest('point must be an integer')
  }

  const [game] = await sql`
    select is_final from games where id = ${gameId} and event_id = ${eventId}
  `
  if (!game) return badRequest('Game not found')

  const isPublished = !game.is_final

  const [score] = await sql`
    insert into scores (event_id, game_id, team_id, point, is_published, updated_at)
    values (${eventId}, ${gameId}, ${teamId}, ${point}, ${isPublished}, now())
    on conflict (event_id, game_id, team_id) do update set
      point = excluded.point,
      is_published = excluded.is_published,
      updated_at = now()
    returning
      event_id as "eventId",
      game_id as "gameId",
      team_id as "teamId",
      point,
      is_published as "isPublished"
  `

  return json({ ok: true, score })
}
