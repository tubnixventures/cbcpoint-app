import { apiFetch } from '../client'

export interface VaultSecretMeta {
  id: string
  name: string
  institutionId: string
  provider: string
  secretType: string
  status: 'ACTIVE' | 'DISABLED' | 'REVOKED'
  version: number
  createdAt: string
  updatedAt: string
  credentialExpiresAt: string | null
}

export interface GatewayReadiness {
  gateway: 'mpesa' | 'paystack' | 'bank'
  ready: boolean
  source: 'vault' | 'environment' | 'none'
  presentSecretTypes: string[]
  missingSecretTypes: string[]
}

export const secretsApi = {
  readiness: () => apiFetch<GatewayReadiness[]>('/v1/institutions/current/payment-readiness'),
  list: (query?: Record<string, string>) =>
    apiFetch<VaultSecretMeta[]>('/v1/institutions/current/secrets', { query }),
  submit: (body: Record<string, unknown>) =>
    apiFetch<VaultSecretMeta>('/v1/institutions/current/secrets', { method: 'POST', body, idempotencyKey: true }),
  rotate: (secretId: string, body: Record<string, unknown>) =>
    apiFetch<VaultSecretMeta>(`/v1/institutions/current/secrets/${secretId}`, {
      method: 'PUT',
      body,
      idempotencyKey: true,
    }),
  lifecycle: (secretId: string, action: 'revoke' | 'disable' | 'enable') =>
    apiFetch<VaultSecretMeta>(`/v1/institutions/current/secrets/${secretId}/${action}`, { method: 'POST' }),
}
