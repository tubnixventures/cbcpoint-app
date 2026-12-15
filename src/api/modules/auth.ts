import { apiFetch } from '../client'

export interface SessionTokens {
  accessToken: string
  refreshToken: string
  activeInstitutionId?: string
  mfaRequired?: boolean
  mfaChallengeToken?: string
}

export interface Membership {
  id: string
  userId: string
  institutionId: string
  institutionName?: string
  accountType: string
  isOwner: boolean
  status: string
}

export interface AuthContext {
  userId: string
  email: string
  fullName: string
  sessionId: string
  activeMembershipId: string
  activeInstitutionId: string
  activePortal: string
  resolvedPermissions: string[]
  isInstitutionOwner: boolean
}

export const authApi = {
  register: (body: Record<string, unknown>) =>
    apiFetch<SessionTokens & { onboardingToken?: string }>('/v1/auth/register', {
      method: 'POST',
      body,
      auth: false,
      noAuthRedirect: true,
    }),
  login: (body: Record<string, unknown>) =>
    apiFetch<SessionTokens>('/v1/auth/login', { method: 'POST', body, auth: false, noAuthRedirect: true }),
  refresh: (refreshToken: string) =>
    apiFetch<SessionTokens>('/v1/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      auth: false,
      noAuthRedirect: true,
    }),
  logout: () => apiFetch('/v1/auth/logout', { method: 'POST' }),
  verifyEmail: (code: string, onboardingToken: string) =>
    fetch('/v1/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${onboardingToken}` },
      body: JSON.stringify({ code }),
    }).then((r) => r.json()),
  requestPasswordReset: (email: string) =>
    apiFetch('/v1/auth/password-reset/request', { method: 'POST', body: { email }, auth: false, noAuthRedirect: true }),
  confirmPasswordReset: (body: Record<string, unknown>) =>
    apiFetch('/v1/auth/password-reset/confirm', { method: 'POST', body, auth: false, noAuthRedirect: true }),
  changePassword: (body: Record<string, unknown>) =>
    apiFetch('/v1/auth/change-password', { method: 'POST', body }),
  mfaChallenge: (body: Record<string, unknown>) =>
    apiFetch<SessionTokens>('/v1/auth/mfa/challenge', { method: 'POST', body, auth: false, noAuthRedirect: true }),
  me: () => apiFetch<{ auth: AuthContext; memberships: Membership[] }>('/v1/identity/me'),
  profile: () => apiFetch<Record<string, unknown>>('/v1/identity/me/profile'),
  updateProfile: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/identity/me/profile', { method: 'PATCH', body }),
  switchPortal: (membershipId: string) =>
    apiFetch<SessionTokens & { activePortal?: string }>('/v1/identity/switch-portal', {
      method: 'POST',
      body: { membershipId },
    }),
  sessions: () => apiFetch<Record<string, unknown>[]>('/v1/identity/sessions'),
  revokeSession: (sessionId: string) =>
    apiFetch(`/v1/identity/sessions/${sessionId}`, { method: 'DELETE' }),
  avatarUploadUrl: (body: Record<string, unknown>) =>
    apiFetch<{ file: Record<string, unknown>; upload: { url: string } }>('/v1/identity/me/avatar/upload-url', {
      method: 'POST',
      body,
    }),
  avatarConfirm: (fileId: string) =>
    apiFetch<Record<string, unknown>>('/v1/identity/me/avatar/confirm', { method: 'POST', body: { fileId } }),
  avatarDownloadUrl: () =>
    apiFetch<{ file: Record<string, unknown>; download: { url: string } }>('/v1/identity/me/avatar/download-url'),
  avatarRemove: () => apiFetch('/v1/identity/me/avatar', { method: 'DELETE' }),
  sandboxBootstrap: () =>
    apiFetch<SessionTokens & { sampleParentSession?: SessionTokens } & Record<string, unknown>>(
      '/v1/sandbox/bootstrap',
      { method: 'POST', auth: false, noAuthRedirect: true },
    ),
}
