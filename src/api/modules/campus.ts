import { apiFetch } from '../client'

/** Timetable, meals, gate, transport, boarding, payroll, inventory, etc. */
export const campusApi = {
  mySchedule: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/timetable/my-schedule', { query }),
  createSlot: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/timetable/slots', { method: 'POST', body }),
  facilities: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/facilities', { query }),
  mealCards: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/meals/cards', { query }),
  mealTransactions: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/meals/transactions', { query }),
  gatePasses: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/gate/passes', { query }),
  gateLogs: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/gate/logs', { query }),
  transportRoutes: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/transport/routes', { query }),
  dormitories: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/boarding/dormitories', { query }),
  allocations: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/boarding/allocations', { query }),
  payrollRuns: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/payroll/runs', { query }),
  payslips: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/payroll/payslips', { query }),
  importJobs: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/imports/jobs', { query }),
  applications: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/admissions/applications', { query }),
  inventoryItems: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/inventory/items', { query }),
  clubs: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/cocurricular/clubs', { query }),
  clubEvents: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/cocurricular/events', { query }),
  createClubEvent: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/cocurricular/events', { method: 'POST', body }),
  updateClubEvent: (eventId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/cocurricular/events/${eventId}`, { method: 'PATCH', body }),
  deleteClubEvent: (eventId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/cocurricular/events/${eventId}`, { method: 'DELETE' }),
  elections: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/cocurricular/elections', { query }),
  election: (electionId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/cocurricular/elections/${electionId}`),
  vote: (electionId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/cocurricular/elections/${electionId}/vote`, { method: 'POST', body }),
  examCampaigns: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/exam-cards/campaigns', { query }),
  vaultDocuments: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/vault/documents', { query }),
  lessonPlans: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/curriculum/lesson-plans', { query }),
  consents: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/guardians/consents', { query }),
  pickups: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/guardians/pickups', { query }),
  adminOverview: () => apiFetch<Record<string, unknown>>('/v1/admin/overview'),
}
