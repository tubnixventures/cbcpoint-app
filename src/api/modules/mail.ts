import { domainsFetch } from '../domainsClient'

export type MailFolder = 'inbox' | 'sent' | 'drafts' | 'archive' | 'trash'

export interface MailMessage {
  id: string
  mailboxId: string
  institutionId: string
  folder: string
  subject: string
  from: string
  to: string[]
  snippet?: string
  text?: string
  html?: string
  isRead: boolean
  trashedAt?: string | null
  createdAt: string
}

export interface MailMessageList {
  items: MailMessage[]
  total?: number
}

/** The email API returns raw arrays; normalize to `{ items }` for the views. */
function toMessageList(data: unknown): MailMessageList {
  if (Array.isArray(data)) return { items: data as MailMessage[], total: data.length }
  const items = (data as { items?: unknown } | null)?.items
  return { items: Array.isArray(items) ? (items as MailMessage[]) : [], total: (data as { total?: number } | null)?.total }
}

/** Single-message reads return `{ message, attachments }`; unwrap the message. */
function toMessage(data: unknown): MailMessage {
  const inner = (data as { message?: unknown } | null)?.message
  return ((inner ?? data) as MailMessage) ?? ({} as MailMessage)
}

export const mailApi = {
  domains: (institutionId: string) =>
    domainsFetch<Record<string, unknown>[]>('/api/v1/email/domains', { query: { institutionId } }),
  mailboxes: (institutionId: string, query?: Record<string, string | number | undefined>) =>
    domainsFetch<Record<string, unknown>[]>('/api/v1/email/mailboxes', { query: { institutionId, ...query } }),
  auditMailboxes: (institutionId: string, query?: Record<string, string | number | undefined>) =>
    domainsFetch<Record<string, unknown>[]>('/api/v1/email/audit/mailboxes', { query: { institutionId, ...query } }),
  auditMessages: async (institutionId: string, query?: Record<string, string | number | undefined>) =>
    toMessageList(
      await domainsFetch<unknown>('/api/v1/email/audit/messages', { query: { institutionId, ...query } }),
    ),
  getMailbox: (mailboxId: string, institutionId: string) =>
    domainsFetch<Record<string, unknown>>(`/api/v1/email/mailboxes/${mailboxId}`, { query: { institutionId } }),
  createMailbox: (body: Record<string, unknown>) =>
    domainsFetch<Record<string, unknown>>('/api/v1/email/mailboxes', { method: 'POST', body }),
  suggestAliases: (body: Record<string, unknown>) =>
    domainsFetch<{
      domain: string
      domainId: string
      sharedDomain: boolean
      aiUsed: boolean
      suggestions: Array<{ alias: string; address: string; available: boolean; recommended: boolean; source: string }>
    }>('/api/v1/email/addresses/suggest', { method: 'POST', body }),
  checkAddress: (institutionId: string, address: string) =>
    domainsFetch<{
      address: string
      available: boolean
      hosted: boolean
      ownedByInstitution: boolean
      sharedDomain: boolean
      reason?: string
    }>('/api/v1/email/addresses/check', { query: { institutionId, address } }),
  messages: async (mailboxId: string, query: Record<string, string | number | undefined>) =>
    toMessageList(
      await domainsFetch<unknown>(`/api/v1/email/mailboxes/${mailboxId}/messages`, { query }),
    ),
  drafts: async (mailboxId: string, institutionId: string, query?: Record<string, string | number | undefined>) =>
    toMessageList(
      await domainsFetch<unknown>(`/api/v1/email/mailboxes/${mailboxId}/drafts`, {
        query: { institutionId, ...query },
      }),
    ),
  getMessage: async (messageId: string, institutionId: string, query?: Record<string, string | number | undefined>) =>
    toMessage(
      await domainsFetch<unknown>(`/api/v1/email/messages/${messageId}`, { query: { institutionId, ...query } }),
    ),
  send: (body: Record<string, unknown>) =>
    domainsFetch<Record<string, unknown>>('/api/v1/email/send', { method: 'POST', body }),
  saveDraft: (body: Record<string, unknown>) =>
    domainsFetch<Record<string, unknown>>('/api/v1/email/drafts', { method: 'POST', body }),
  deleteDraft: (draftId: string, institutionId: string) =>
    domainsFetch(`/api/v1/email/drafts/${draftId}`, { method: 'DELETE', query: { institutionId } }),
  bulk: (body: Record<string, unknown>) =>
    domainsFetch<{ processed: number; succeeded: number; failed: number }>(
      '/api/v1/email/messages/bulk',
      { method: 'POST', body },
    ),
  remove: (messageId: string, query: Record<string, string | number | undefined>) =>
    domainsFetch(`/api/v1/email/messages/${messageId}`, { method: 'DELETE', query }),
  archive: (messageId: string, institutionId: string) =>
    domainsFetch(`/api/v1/email/messages/${messageId}/archive`, { method: 'POST', body: { institutionId } }),
  setRead: (messageId: string, institutionId: string, read: boolean) =>
    domainsFetch(`/api/v1/email/messages/${messageId}/${read ? 'read' : 'unread'}`, {
      method: 'POST',
      body: { institutionId },
    }),
  move: (messageId: string, body: Record<string, unknown>) =>
    domainsFetch(`/api/v1/email/messages/${messageId}/move`, { method: 'POST', body }),
  reply: (messageId: string, body: Record<string, unknown>) =>
    domainsFetch(`/api/v1/email/messages/${messageId}/reply`, { method: 'POST', body }),
  forward: (messageId: string, body: Record<string, unknown>) =>
    domainsFetch(`/api/v1/email/messages/${messageId}/forward`, { method: 'POST', body }),
}
