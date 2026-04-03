import sql from './_shared/db.js'
import { json, badRequest, methodNotAllowed } from './_shared/response.js'

export default async (req: Request) => {
  if (req.method !== 'GET') return methodNotAllowed()

  const url = new URL(req.url)
  const eventId = url.searchParams.get('eventId')
  if (!eventId) return badRequest('eventId is required')

  const teams = await sql`
    select
      id,
      name,
      color,
      sort_order as "sortOrder"
    from teams
    where event_id = ${eventId}
    order by sort_order
  `

  return json({ teams })
}
