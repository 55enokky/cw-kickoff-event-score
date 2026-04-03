import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '../lib/api'

export function usePublishFinal(eventId: string | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () =>
      apiFetch('/final-scores-publish', {
        method: 'POST',
        body: JSON.stringify({ eventId }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leaderboard', eventId] })
    },
  })
}
