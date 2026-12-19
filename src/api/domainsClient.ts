import { nanoid } from 'nanoid'
import { z } from 'zod'
import { ApiError, tryRefreshTokens } from './client'
import { outboxAdd } from '@/pwa/outbox'

let tokenGetter: () => string | null = () => null

export function setDomainsTokenGetter(fn: () => string | null) {
  tokenGetter = fn
}

const successSchema = z.object({
  success: z.literal(true),
  message: z.string().catch(''),
  data: z.unknown(),
  meta: z.record(z.string(), z.unknown()).catch({}),
})

const errorSchema = z.object({
  success: z.literal(false),
  error: z.object({ code: z.string().catch('UNKNOWN'), message: z.string().catch('Request failed') }).catch({
    code: 'UNKNOWN',
    message: 'Request failed',
  }),
})

export function domainsBaseUrl(): string {
  return (import.meta.env.VITE_DOMAINS_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || (import.meta.env.DEV ? '' : 'https://cbcpoint-domains.tubnixventures.workers.dev')
}

export interface DomainsRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  query?: Record<string, string | number | undefined>
  body?: unknown
  auth?: boolean
  noAuthRedirect?: boolean
  /** Queue for offline replay when the network fails (default true for authed mutations). */
  queueable?: boolean
  /** Human label shown in the pending-sync list. */
  queueLabel?: string
  /** @internal Set when retrying after a silent refresh — never pass directly. */
  _retried?: boolean
}

export async function domainsFetch<T = unknown>(path: string, opts: DomainsRequestOptions = {}): Promise<T> {
  const method = opts.method ?? 'GET'
  const url = new URL(`${domainsBaseUrl()}${path}`, window.location.origin)
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    if (v !== undefined) url.searchParams.set(k, String(v))
  }
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Request-Id': `web_${nanoid(16)}`,
  }
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  if (opts.auth !== false) {
    const token = tokenGetter()
    if (token) headers.Authorization = `Bearer ${token}`
  }
  let res: Response
  try {
    res = await fetch(url.toString(), {
      method,
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    })
  } catch {
    const queueable = opts.queueable ?? (method !== 'GET' && opts.auth !== false)
    if (queueable && method !== 'GET') {
      try {
        await outboxAdd({
          method: method as 'POST' | 'PUT' | 'PATCH' | 'DELETE',
          url: url.toString(),
          body: opts.body,
          idempotencyKey: nanoid(24),
          label: opts.queueLabel ?? `${method} ${url.pathname}`,
        })
        window.dispatchEvent(new CustomEvent('cbcpoint:outbox-changed'))
      } catch {
        /* fall through to the network error */
      }
      throw new ApiError(0, 'OFFLINE_QUEUED', 'Saved offline — it will sync when you are back online.')
    }
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the email service. Check your connection.')
  }
  // A domains 401 never logs the user out: the core API is the source of truth
  // for session validity, and a domains rejection usually means the email
  // service is misconfigured — not that the user's session expired.
  if (res.status === 401 && opts.auth !== false && !opts.noAuthRedirect) {
    if (!opts._retried && (await tryRefreshTokens())) {
      return domainsFetch<T>(path, { ...opts, _retried: true })
    }
    throw new ApiError(
      401,
      'DOMAINS_UNAUTHORIZED',
      'The email service rejected the request. Sign-in still works — the email service may be misconfigured.',
    )
  }
  const json = (await res.json().catch(() => null)) as unknown
  if (!res.ok) {
    const parsed = errorSchema.safeParse(json)
    if (parsed.success) throw new ApiError(res.status, parsed.data.error.code, parsed.data.error.message)
    throw new ApiError(res.status, 'HTTP_ERROR', `Request failed (${res.status})`)
  }
  const parsed = successSchema.safeParse(json)
  if (!parsed.success) throw new ApiError(res.status, 'BAD_ENVELOPE', 'Unexpected server response shape')
  return parsed.data.data as T
}
