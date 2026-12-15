import { apiFetch } from '../client'

/** Timetable, meals, gate, transport, boarding, payroll, inventory, etc. */
export const campusApi = {
  mySchedule: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/timetable/my-schedule', { query }),
  createSlot: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/timetable/slots', { method: 'POST', body }),
  facilities: () => apiFetch<Record<string, unknown>[]>('/v1/facilities'),
  mealCards: () => apiFetch<Record<string, unknown>[]>('/v1/meals/cards'),
  mealTransactions: () => apiFetch<Record<string, unknown>[]>('/v1/meals/transactions'),
  gatePasses: () => apiFetch<Record<string, unknown>[]>('/v1/gate/passes'),
  gateLogs: () => apiFetch<Record<string, unknown>[]>('/v1/gate/logs'),
  transportRoutes: () => apiFetch<Record<string, unknown>[]>('/v1/transport/routes'),
  dormitories: () => apiFetch<Record<string, unknown>[]>('/v1/boarding/dormitories'),
  allocations: () => apiFetch<Record<string, unknown>[]>('/v1/boarding/allocations'),
  payrollRuns: () => apiFetch<Record<string, unknown>[]>('/v1/payroll/runs'),
  payslips: () => apiFetch<Record<string, unknown>[]>('/v1/payroll/payslips'),
  importJobs: () => apiFetch<Record<string, unknown>[]>('/v1/imports/jobs'),
  applications: () => apiFetch<Record<string, unknown>[]>('/v1/admissions/applications'),
  inventoryItems: () => apiFetch<Record<string, unknown>[]>('/v1/inventory/items'),
  clubs: () => apiFetch<Record<string, unknown>[]>('/v1/cocurricular/clubs'),
  examCampaigns: () => apiFetch<Record<string, unknown>[]>('/v1/exam-cards/campaigns'),
  vaultDocuments: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/vault/documents', { query }),
  lessonPlans: () => apiFetch<Record<string, unknown>[]>('/v1/curriculum/lesson-plans'),
  consents: () => apiFetch<Record<string, unknown>[]>('/v1/guardians/consents'),
  pickups: () => apiFetch<Record<string, unknown>[]>('/v1/guardians/pickups'),
  adminOverview: () => apiFetch<Record<string, unknown>>('/v1/admin/overview'),
}
