import { ApiError, apiFetch } from '../client'

export const institutionsApi = {
  onboard: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/institutions/onboard', { method: 'POST', body }),
  /** Pre-login school setup using the registration onboarding token. */
  onboardWithToken: async (body: Record<string, unknown>, token: string) => {
    const res = await fetch('/v1/institutions/onboard', {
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
      throw new ApiError(res.status, json?.error?.code ?? 'HTTP_ERROR', json?.message ?? 'School setup failed')
    }
    return json.data as Record<string, unknown>
  },
  current: () => apiFetch<Record<string, unknown>>('/v1/institutions/current'),
  updateConfig: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/institutions/current/config', { method: 'PATCH', body }),
  branches: () => apiFetch<Record<string, unknown>[]>('/v1/institutions/current/branches'),
  createBranch: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/institutions/current/branches', { method: 'POST', body }),
  branchSummary: (branchId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/institutions/current/branches/${branchId}/summary`),
  educationLevels: () => apiFetch<{ levels: Record<string, unknown>[] }>('/v1/institutions/education-levels'),
  roles: () => apiFetch<Record<string, unknown>[]>('/v1/institutions/current/roles'),
  createRole: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/institutions/current/roles', { method: 'POST', body }),
  permissionsCatalog: () =>
    apiFetch<{ permissions: Record<string, unknown>[] }>('/v1/institutions/current/roles/permissions-catalog'),
  memberships: () => apiFetch<Record<string, unknown>[]>('/v1/institutions/current/memberships'),
  auditLogs: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/institutions/current/audit-logs', { query }),
  paymentSettings: () => apiFetch<Record<string, unknown>>('/v1/institutions/current/payment-settings'),
  updatePaymentSettings: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/institutions/current/payment-settings', { method: 'PUT', body }),
  onboardGuardian: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/institutions/current/guardians', { method: 'POST', body }),
}
