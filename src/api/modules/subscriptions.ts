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

export const subscriptionsApi = {
  mine: (studentId?: string, token?: string) =>
    apiFetch<LearnerSubscriptionStatus>('/v1/subscriptions/mine', {
      query: { studentId },
      token,
      noAuthRedirect: Boolean(token),
    }),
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
