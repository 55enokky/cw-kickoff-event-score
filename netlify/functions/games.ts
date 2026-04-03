import sql from './_shared/db.js'
import { json, badRequest, methodNotAllowed } from './_shared/response.js'

export default async (req: Request) => {
  if (req.method !== 'GET') return methodNotAllowed()

  const url = new URL(req.url)
  const eventId = url.searchParams.get('eventId')
  if (!eventId) return badRequest('eventId is required')

  const games = await sql`
    select
      id,
      name,
      is_final as "isFinal",
      game_order as "gameOrder"
    from games
    where event_id = ${eventId}
    order by game_order
  `

  return json({ games })
}
