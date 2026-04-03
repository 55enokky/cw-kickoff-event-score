import sql from './_shared/db.js'
import { json, badRequest, methodNotAllowed } from './_shared/response.js'

export default async (req: Request) => {
  if (req.method !== 'GET') return methodNotAllowed()

  const url = new URL(req.url)
  const eventId = url.searchParams.get('eventId')
  const gameId = url.searchParams.get('gameId')
  if (!eventId || !gameId) return badRequest('eventId and gameId are required')

  const [game] = await sql`
    select id, name from games where id = ${gameId} and event_id = ${eventId}
  `
  if (!game) return json(null, 404)

  const items = await sql`
    select
      t.id as "teamId",
      t.name as "teamName",
      s.point is not null as "isRegistered",
      s.point,
      s.updated_at as "updatedAt"
    from teams t
    left join scores s
      on s.team_id = t.id
      and s.game_id = ${gameId}
      and s.event_id = ${eventId}
    where t.event_id = ${eventId}
    order by t.sort_order
  `

  return json({ gameId: game.id, gameName: game.name, items })
}
