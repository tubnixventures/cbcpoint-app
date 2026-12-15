import { ApiError, apiFetch } from '../client'

/** Staff, guardians, pastoral, discipline, communications, notifications, library. */
export const peopleApi = {
  staff: (query?: Record<string, string>) => apiFetch<Record<string, unknown>[]>('/v1/staff', { query }),
  onboardStaff: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/staff', { method: 'POST', body }),
  staffLeaves: () => apiFetch<Record<string, unknown>[]>('/v1/staff/leaves'),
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
  conversations: () => apiFetch<Record<string, unknown>[]>('/v1/communications/conversations'),
  libraryResources: () => apiFetch<Record<string, unknown>[]>('/v1/library/resources'),
  linkBootstrap: async (body: Record<string, unknown>, token: string) => {
    const res = await fetch('/v1/guardian-links/bootstrap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    })
    const json = (await res.json().catch(() => null)) as {
      success?: boolean
      message?: string
      data?: Record<string, unknown>
      error?: { code?: string }
    } | null
    if (!res.ok || !json?.success) {
      throw new ApiError(res.status, json?.error?.code ?? 'HTTP_ERROR', json?.message ?? 'Link request failed')
    }
    return json.data as Record<string, unknown>
  },
  linkRequest: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/guardians/link-requests', { method: 'POST', body }),
  linkRequests: (direction: 'incoming' | 'outgoing') =>
    apiFetch<Record<string, unknown>[]>('/v1/guardians/link-requests', { query: { direction } }),
  linkRequestDetail: (id: string) => apiFetch<Record<string, unknown>>(`/v1/guardians/link-requests/${id}`),
  linkApprove: (id: string, decision: 'approve' | 'reject') =>
    apiFetch<Record<string, unknown>>(`/v1/guardians/link-requests/${id}/approve`, { method: 'POST', body: { decision } }),
  linkConfirm: (id: string, otp: string) =>
    apiFetch<Record<string, unknown>>(`/v1/guardians/link-requests/${id}/confirm`, { method: 'POST', body: { otp } }),
  linkCancel: (id: string) => apiFetch<Record<string, unknown>>(`/v1/guardians/link-requests/${id}/cancel`, { method: 'POST' }),
  studentLinks: (studentId: string) =>
    apiFetch<Record<string, unknown>[]>(`/v1/guardians/students/${studentId}/links`),
}
