import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../lib/api'
import type { RecentScoreItem } from '../types'

export function useRecentScores(eventId: string | null, gameId: string | null) {
  return useQuery({
    queryKey: ['recent-scores', eventId, gameId],
    queryFn: () =>
      apiFetch<{ items: RecentScoreItem[] }>(
        `/recent-scores?eventId=${eventId}&gameId=${gameId}`
      ).then((r) => r.items),
    enabled: !!eventId && !!gameId,
  })
}
