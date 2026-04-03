import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../lib/api'
import type { LeaderboardData } from '../types'

export function useLeaderboard(eventId: string | null, enabled = true) {
  return useQuery({
    queryKey: ['leaderboard', eventId],
    queryFn: () => apiFetch<LeaderboardData>(`/leaderboard?eventId=${eventId}`),
    enabled: !!eventId && enabled,
    refetchInterval: 3000,
  })
}
