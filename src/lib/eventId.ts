const KEY = 'eventId'

export function getEventId(): string | null {
  // First check URL query param
  const params = new URLSearchParams(window.location.search)
  const fromUrl = params.get('eventId')
  if (fromUrl) {
    localStorage.setItem(KEY, fromUrl)
    return fromUrl
  }
  return localStorage.getItem(KEY)
}

export function setEventId(id: string) {
  localStorage.setItem(KEY, id)
}
