import sql from './_shared/db.js'
import { json, badRequest, methodNotAllowed } from './_shared/response.js'

export default async (req: Request) => {
  if (req.method !== 'POST') return methodNotAllowed()

  let body: { eventId?: string }
  try {
    body = await req.json()
  } catch {
    return badRequest('Invalid JSON')
  }

  const { eventId } = body
  if (!eventId) return badRequest('eventId is required')

  const [finalGame] = await sql`
    select id from games where event_id = ${eventId} and is_final = true
  `
  if (!finalGame) return badRequest('Final game not found')

  await sql`
    update scores
    set is_published = true, updated_at = now()
    where event_id = ${eventId}
      and game_id = ${finalGame.id}
      and is_published = false
  `

  return json({ ok: true })
}
