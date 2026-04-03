import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../lib/api'
import type { Team } from '../types'

export function useTeams(eventId: string | null) {
  return useQuery({
    queryKey: ['teams', eventId],
    queryFn: () => apiFetch<{ teams: Team[] }>(`/teams?eventId=${eventId}`).then((r) => r.teams),
    enabled: !!eventId,
  })
}
