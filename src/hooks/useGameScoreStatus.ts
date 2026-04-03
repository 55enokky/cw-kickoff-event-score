import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../lib/api'
import type { GameScoreStatus } from '../types'

export function useGameScoreStatus(eventId: string | null, gameId: string | null) {
  return useQuery({
    queryKey: ['game-score-status', eventId, gameId],
    queryFn: () =>
      apiFetch<GameScoreStatus>(
        `/game-score-status?eventId=${eventId}&gameId=${gameId}`
      ),
    enabled: !!eventId && !!gameId,
  })
}
