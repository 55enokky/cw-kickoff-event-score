import sql from './_shared/db.js'
import { json, badRequest, methodNotAllowed } from './_shared/response.js'

type Phase = 'waiting' | 'live' | 'mid_result' | 'final_battle' | 'final_result'

const VALID_TRANSITIONS: Record<Phase, Phase[]> = {
  waiting: ['live'],
  live: ['mid_result'],
  mid_result: ['final_battle'],
  final_battle: ['final_result'],
  final_result: ['waiting'],
}

export default async (req: Request) => {
  const url = new URL(req.url)

  if (req.method === 'GET') {
    const eventId = url.searchParams.get('eventId')
    if (!eventId) return badRequest('eventId is required')

    const [row] = await sql`
      select event_id as "eventId", phase, updated_at as "updatedAt"
      from app_state where event_id = ${eventId}
    `
    if (!row) return json(null, 404)
    return json(row)
  }

  if (req.method === 'POST') {
    let body: { eventId?: string; phase?: string }
    try {
      body = await req.json()
    } catch {
      return badRequest('Invalid JSON')
    }

    const { eventId, phase } = body
    if (!eventId || !phase) return badRequest('eventId and phase are required')

    const [current] = await sql`
      select phase from app_state where event_id = ${eventId}
    `
    if (!current) return badRequest('Event not found')

    const allowed = VALID_TRANSITIONS[current.phase as Phase]
    if (!allowed.includes(phase as Phase)) {
      return badRequest(`Cannot transition from ${current.phase} to ${phase}`)
    }

    const [row] = await sql`
      update app_state set phase = ${phase}, updated_at = now()
      where event_id = ${eventId}
      returning event_id as "eventId", phase, updated_at as "updatedAt"
    `
    return json(row)
  }

  return methodNotAllowed()
}
