import { apiFetch } from '../client'

export const academicsApi = {
  structure: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>>('/v1/academics/structure', { query }),
  createYear: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/academics/years', { method: 'POST', body }),
  createTerm: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/academics/terms', { method: 'POST', body }),
  createClass: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/academics/classes', { method: 'POST', body }),
  createStream: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/academics/streams', { method: 'POST', body }),
  createSubject: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/academics/subjects', { method: 'POST', body }),
  students: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/academics/students', { query }),
  enrollStudent: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/academics/students', { method: 'POST', body }),
  createLearnerByBirthCert: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/academics/students', {
      method: 'POST',
      body: { ...body, registrationMethod: 'birth_certificate', strictBirthCertificate: true },
    }),
  linkStudent: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/academics/students/link', { method: 'POST', body }),
  updateStudent: (studentId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/academics/students/${studentId}`, { method: 'PATCH', body }),
  studentHistory: (studentId: string, query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>>(`/v1/academics/students/${studentId}/history`, { query }),
  studentTransitions: (studentId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/academics/students/${studentId}/transitions`),
  progressionPreview: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/academics/progression/preview', { method: 'POST', body }),
  progressionExecute: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/academics/progression/execute', { method: 'POST', body }),
  bootstrapLevels: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/academics/bootstrap-levels', { method: 'POST', body }),
  goals: (studentId: string, query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>(`/v1/academics/students/${studentId}/goals`, { query }),
  createGoal: (studentId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/academics/students/${studentId}/goals`, { method: 'POST', body }),
}
