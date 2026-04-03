import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '../lib/api'

interface UpsertPayload {
  eventId: string
  gameId: string
  teamId: string
  point: number
}

export function useUpsertScore() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpsertPayload) =>
      apiFetch('/scores-upsert', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['game-score-status', vars.eventId, vars.gameId] })
      qc.invalidateQueries({ queryKey: ['recent-scores', vars.eventId, vars.gameId] })
    },
  })
}
