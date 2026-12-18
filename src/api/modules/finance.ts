import { apiFetch } from '../client'

export const financeApi = {
  accounts: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/finance/accounts', { query }),
  structures: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/finance/structures', { query }),
  createStructure: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/finance/structures', { method: 'POST', body }),
  invoices: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/finance/invoices', { query }),
  createInvoice: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/finance/invoices', { method: 'POST', body }),
  adjustments: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/finance/adjustments', { method: 'POST', body }),
  transactions: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/finance/transactions', { query }),
  receipts: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/finance/receipts', { query }),
  reports: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>>('/v1/finance/reports', { query }),
  reconciliation: () => apiFetch<Record<string, unknown>>('/v1/finance/reconciliation'),
  recordManual: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/finance/payments/manual', { method: 'POST', body, idempotencyKey: true }),
  verifyManual: (transactionId: string, decision: 'approve' | 'reject') =>
    apiFetch<Record<string, unknown>>(`/v1/finance/payments/manual/${transactionId}/verify`, {
      method: 'POST',
      body: { decision },
    }),
  providers: () => apiFetch<Record<string, unknown>[]>('/v1/payments/providers'),
  initiateMpesa: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/payments/mpesa/initiate', { method: 'POST', body, idempotencyKey: true }),
  verifyMpesa: (reference: string) => apiFetch<Record<string, unknown>>(`/v1/payments/mpesa/verify/${reference}`),
  initiatePaystack: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/payments/paystack/initiate', { method: 'POST', body, idempotencyKey: true }),
  verifyPaystack: (reference: string) =>
    apiFetch<Record<string, unknown>>(`/v1/payments/paystack/verify/${reference}`),
  initiateBank: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/payments/bank/initiate', { method: 'POST', body, idempotencyKey: true }),
  refund: (reference: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/payments/${reference}/refund`, { method: 'POST', body }),
}
