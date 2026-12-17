import { apiFetch } from '../client'

export interface SubscriptionPeriod {
  period: string
  amountDue: number
  amountPaid: number
  currency: string
  status: 'unpaid' | 'partial' | 'paid'
}

export interface LearnerSubscriptionStatus {
  userId: string
  institutionId: string
  level: string
  currency: string
  currentPeriod: string
  current: SubscriptionPeriod
  arrears: SubscriptionPeriod[]
  arrearsTotal: number
  currentDue: number
  totalDue: number
  canLogin: boolean
}

export interface PaystackCheckoutInit {
  provider: string
  reference: string
  authorizationUrl?: string
  status: string
}

export const subscriptionsApi = {
  mine: (studentId?: string, token?: string) =>
    apiFetch<LearnerSubscriptionStatus>('/v1/subscriptions/mine', {
      query: { studentId },
      token,
      noAuthRedirect: Boolean(token),
    }),
  /** Step 1 of the Paystack-only platform checkout: returns a redirect URL. */
  initializePaystack: (body: Record<string, unknown>, token?: string) =>
    apiFetch<PaystackCheckoutInit>('/v1/subscriptions/paystack/initialize', {
      method: 'POST',
      body,
      token,
      idempotencyKey: true,
      noAuthRedirect: Boolean(token),
    }),
  /** Step 2: records a Paystack-verified payment (or a platform-admin waiver). */
  pay: (body: Record<string, unknown>, token?: string) =>
    apiFetch<{ payment: Record<string, unknown>; unallocated: number }>('/v1/subscriptions/pay', {
      method: 'POST',
      body,
      token,
      idempotencyKey: true,
      noAuthRedirect: Boolean(token),
    }),
  billingPreview: (period?: string) =>
    apiFetch<{ teacherCount: number; estimated: boolean; statement: Record<string, unknown> }>(
      '/v1/institutions/current/billing-preview',
      { query: { period } },
    ),
}
