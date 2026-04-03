import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '../lib/api'
import type { AppState, Phase } from '../types'

export function useAppState(eventId: string | null) {
  return useQuery({
    queryKey: ['app-state', eventId],
    queryFn: () => apiFetch<AppState>(`/app-state?eventId=${eventId}`),
    enabled: !!eventId,
  })
}

export function useUpdatePhase(eventId: string | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (phase: Phase) =>
      apiFetch('/app-state', {
        method: 'POST',
        body: JSON.stringify({ eventId, phase }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['app-state', eventId] })
      qc.invalidateQueries({ queryKey: ['leaderboard', eventId] })
    },
  })
}
