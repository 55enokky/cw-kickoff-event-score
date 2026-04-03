import { useMutation } from '@tanstack/react-query'
import { apiFetch } from '../lib/api'
import { setEventId } from '../lib/eventId'

interface SetupPayload {
  teamCount: number
  eventName: string
  games: { name: string; isFinal: boolean }[]
}

export function useSetupEvent() {
  return useMutation({
    mutationFn: (payload: SetupPayload) =>
      apiFetch<{ eventId: string }>('/setup-event', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => {
      setEventId(data.eventId)
    },
  })
}
