import { apiFetch } from '../client'

export const institutionsApi = {
  search: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/institutions/search', { query }),
  onboard: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/institutions/onboard', { method: 'POST', body }),
  /** Pre-login school setup using the registration onboarding token. */
  onboardWithToken: (body: Record<string, unknown>, token: string) =>
    apiFetch<Record<string, unknown>>('/v1/institutions/onboard', {
      method: 'POST',
      body,
      token,
      noAuthRedirect: true,
    }),
  current: () => apiFetch<Record<string, unknown>>('/v1/institutions/current'),
  updateConfig: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/institutions/current/config', { method: 'PATCH', body }),
  branches: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/institutions/current/branches', { query }),
  createBranch: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/institutions/current/branches', { method: 'POST', body }),
  branchSummary: (branchId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/institutions/current/branches/${branchId}/summary`),
  educationLevels: () => apiFetch<{ levels: Record<string, unknown>[] }>('/v1/institutions/education-levels'),
  roles: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/institutions/current/roles', { query }),
  createRole: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/institutions/current/roles', { method: 'POST', body }),
  permissionsCatalog: () =>
    apiFetch<{ permissions: Record<string, unknown>[] }>('/v1/institutions/current/roles/permissions-catalog'),
  memberships: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/institutions/current/memberships', { query }),
  auditLogs: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/institutions/current/audit-logs', { query }),
  paymentSettings: () => apiFetch<Record<string, unknown>>('/v1/institutions/current/payment-settings'),
  updatePaymentSettings: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/institutions/current/payment-settings', { method: 'PUT', body }),
  modulesCatalog: () =>
    apiFetch<{ modules: Array<{ key: string; label: string; description: string }>; enabledModules: string[] }>(
      '/v1/institutions/modules/catalog',
    ),
  delinkMembership: (membershipId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/institutions/current/memberships/${membershipId}/delink`, {
      method: 'POST',
      body,
    }),
  onboardGuardian: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/institutions/current/guardians', { method: 'POST', body }),
}
