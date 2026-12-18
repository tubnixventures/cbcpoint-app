import { apiFetch } from '../client'

/** Staff, guardians, pastoral, discipline, communications, notifications, library. */
export const peopleApi = {
  staff: (query?: Record<string, string>) => apiFetch<Record<string, unknown>[]>('/v1/staff', { query }),
  onboardStaff: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/staff', { method: 'POST', body }),
  staffLeaves: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/staff/leaves', { query }),
  requestLeave: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/staff/leaves', { method: 'POST', body }),
  disciplineCases: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/discipline/cases', { query }),
  openDisciplineCase: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/discipline/cases', { method: 'POST', body }),
  disciplineSummary: () => apiFetch<Record<string, unknown>>('/v1/discipline/reports/summary'),
  pastoralRecords: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/pastoral/records', { query }),
  recordPastoral: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/pastoral/records', { method: 'POST', body }),
  notifications: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/notifications', { query }),
  markNotificationRead: (id: string) =>
    apiFetch<Record<string, unknown>>(`/v1/notifications/${id}/read`, { method: 'PATCH' }),
  conversations: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/communications/conversations', { query }),
  libraryResources: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/library/resources', { query }),
  myLearners: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/guardians/learners', { query }),
  createLearner: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/guardians/learners', { method: 'POST', body }),
  updateLearner: (learnerId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/guardians/learners/${learnerId}`, { method: 'PATCH', body }),
  resetLearnerPassword: (learnerId: string, newPassword: string) =>
    apiFetch<Record<string, unknown>>(`/v1/guardians/learners/${learnerId}/reset-password`, {
      method: 'POST',
      body: { newPassword },
    }),
  linkBootstrap: (body: Record<string, unknown>, token: string) =>
    apiFetch<Record<string, unknown>>('/v1/guardian-links/bootstrap', {
      method: 'POST',
      body,
      token,
      noAuthRedirect: true,
    }),
  linkRequest: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/guardians/link-requests', { method: 'POST', body }),
  linkRequests: (direction: 'incoming' | 'outgoing', query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/guardians/link-requests', { query: { direction, ...query } }),
  linkRequestDetail: (id: string) => apiFetch<Record<string, unknown>>(`/v1/guardians/link-requests/${id}`),
  linkApprove: (id: string, decision: 'approve' | 'reject') =>
    apiFetch<Record<string, unknown>>(`/v1/guardians/link-requests/${id}/approve`, { method: 'POST', body: { decision } }),
  linkConfirm: (id: string, otp: string) =>
    apiFetch<Record<string, unknown>>(`/v1/guardians/link-requests/${id}/confirm`, { method: 'POST', body: { otp } }),
  linkCancel: (id: string) => apiFetch<Record<string, unknown>>(`/v1/guardians/link-requests/${id}/cancel`, { method: 'POST' }),
  studentLinks: (studentId: string) =>
    apiFetch<Record<string, unknown>[]>(`/v1/guardians/students/${studentId}/links`),
}
