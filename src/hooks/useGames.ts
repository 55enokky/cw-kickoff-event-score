import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../lib/api'
import type { Game } from '../types'

export function useGames(eventId: string | null) {
  return useQuery({
    queryKey: ['games', eventId],
    queryFn: () => apiFetch<{ games: Game[] }>(`/games?eventId=${eventId}`).then((r) => r.games),
    enabled: !!eventId,
  })
}
