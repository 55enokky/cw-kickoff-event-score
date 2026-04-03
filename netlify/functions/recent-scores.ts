import sql from './_shared/db.js'
import { json, badRequest, methodNotAllowed } from './_shared/response.js'

export default async (req: Request) => {
  if (req.method !== 'GET') return methodNotAllowed()

  const url = new URL(req.url)
  const eventId = url.searchParams.get('eventId')
  const gameId = url.searchParams.get('gameId')
  if (!eventId || !gameId) return badRequest('eventId and gameId are required')

  const items = await sql`
    select
      s.team_id as "teamId",
      t.name as "teamName",
      s.point,
      s.updated_at as "updatedAt"
    from scores s
    join teams t on t.id = s.team_id
    where s.event_id = ${eventId}
      and s.game_id = ${gameId}
    order by s.updated_at desc
  `

  return json({ items })
}
