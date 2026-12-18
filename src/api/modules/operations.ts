import { apiFetch } from '../client'

/** Attendance, assignments, examinations, results, certificates, transfers. */
export const operationsApi = {
  markAttendance: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/attendance/mark', {
      method: 'POST',
      body,
      idempotencyKey: typeof body.clientBatchId === 'string' ? body.clientBatchId : true,
      queueLabel: 'Class register',
    }),
  attendance: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/attendance', { query }),
  assignments: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/assignments', { query }),
  createAssignment: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/assignments', { method: 'POST', body }),
  examinations: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/examinations', { query }),
  createExamination: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/examinations', { method: 'POST', body }),
  results: (query?: Record<string, string>) => apiFetch<Record<string, unknown>[]>('/v1/results', { query }),
  enterResult: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/results/enter', { method: 'POST', body }),
  transitionResult: (resultId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/results/${resultId}/transition`, { method: 'POST', body }),
  reportCards: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/results/report-cards', { query }),
  certificates: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/certificates', { query }),
  issueCertificate: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/certificates/issue', { method: 'POST', body }),
  transfers: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/transfers', { query }),
  initiateTransfer: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/transfers/initiate', { method: 'POST', body }),
  decideTransfer: (transferId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/transfers/${transferId}/decision`, { method: 'POST', body }),
  transferRequest: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/transfers/requests', { method: 'POST', body }),
  transfersMine: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/transfers/mine', { query }),
  releaseDecision: (transferId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/transfers/${transferId}/release-decision`, { method: 'POST', body }),
  acceptDecision: (transferId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/transfers/${transferId}/accept-decision`, { method: 'POST', body }),
  checkin: (transferId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/transfers/${transferId}/checkin`, { method: 'POST' }),
  cancelTransfer: (transferId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/transfers/${transferId}/cancel`, { method: 'POST' }),
}
