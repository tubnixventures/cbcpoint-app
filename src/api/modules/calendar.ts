import { apiFetch } from '../client'

export interface CalendarEventItem {
  id: string
  title: string
  description?: string
  eventType: string
  startsAt: string
  endsAt?: string
  allDay: boolean
  audience: string[]
  location?: string
}

export const calendarApi = {
  events: (query?: Record<string, string>) =>
    apiFetch<CalendarEventItem[]>('/v1/calendar/events', { query }),
  upcoming: (limit = 5) =>
    apiFetch<CalendarEventItem[]>('/v1/calendar/upcoming', { query: { limit: String(limit) } }),
  create: (body: Record<string, unknown>) =>
    apiFetch<CalendarEventItem>('/v1/calendar/events', { method: 'POST', body }),
  update: (eventId: string, body: Record<string, unknown>) =>
    apiFetch<CalendarEventItem>(`/v1/calendar/events/${eventId}`, { method: 'PATCH', body }),
  remove: (eventId: string) =>
    apiFetch(`/v1/calendar/events/${eventId}`, { method: 'DELETE' }),
}
