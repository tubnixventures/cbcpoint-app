import { nanoid } from 'nanoid'
import { z } from 'zod'
import { outboxAdd } from '@/pwa/outbox'

export class ApiError extends Error {
  status: number
  code: string
  details: unknown[]

  constructor(status: number, code: string, message: string, details: unknown[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

const errorEnvelopeSchema = z.object({
  success: z.literal(false),
  message: z.string().catch('Request failed'),
  error: z
    .object({ code: z.string().catch('UNKNOWN'), details: z.array(z.unknown()).catch([]) })
    .catch({ code: 'UNKNOWN', details: [] }),
})

const successEnvelopeSchema = z.object({
  success: z.literal(true),
  message: z.string().catch(''),
  data: z.unknown(),
  meta: z.record(z.string(), z.unknown()).catch({}),
})

let tokenGetter: () => string | null = () => null
let unauthorizedHandler: () => void = () => {}
let refreshHandler: (() => Promise<boolean>) | null = null
/** Single-flight refresh: parallel 401s must not race the rotating refresh token. */
let refreshPromise: Promise<boolean> | null = null

export function setAuthTokenGetter(fn: () => string | null) {
  tokenGetter = fn
}

export function getAuthToken(): string | null {
  return tokenGetter()
}

export function onUnauthorized(fn: () => void) {
  unauthorizedHandler = fn
}

export function setAuthRefresher(fn: () => Promise<boolean>) {
  refreshHandler = fn
}

/** Shared single-flight refresh for the core and domains clients. */
export async function tryRefreshTokens(): Promise<boolean> {
  if (!refreshHandler) return false
  if (!refreshPromise) {
    refreshPromise = refreshHandler().catch(() => false)
    void refreshPromise.finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

export function apiBaseUrl(): string {
  return (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || (import.meta.env.DEV ? '' : 'https://cbcpoint.tubnixventures.workers.dev')
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  query?: Record<string, string | number | undefined>
  body?: unknown
  /** Explicit bearer token override (e.g. short-lived billing tokens). */
  token?: string
  /** Attach the bearer token (default true). */
  auth?: boolean
  /** Skip the global 401 → logout redirect (for login/refresh calls). */
  noAuthRedirect?: boolean
  /** Send an Idempotency-Key header (generated when `true`). */
  idempotencyKey?: string | true
  /** Queue for offline replay when the network fails (default true for authed mutations). */
  queueable?: boolean
  /** Human label shown in the pending-sync list. */
  queueLabel?: string
  /** @internal Set when retrying after a silent refresh — never pass directly. */
  _retried?: boolean
}

export async function apiFetch<T = unknown>(path: string, opts: ApiRequestOptions = {}): Promise<T> {
  const method = opts.method ?? 'GET'
  const url = new URL(`${apiBaseUrl()}${path}`, window.location.origin)
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    if (v !== undefined) url.searchParams.set(k, String(v))
  }
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Request-Id': `web_${nanoid(16)}`,
  }
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  if (opts.auth !== false) {
    const token = opts.token ?? tokenGetter()
    if (token) headers.Authorization = `Bearer ${token}`
  }
  if (opts.idempotencyKey) {
    headers['Idempotency-Key'] = opts.idempotencyKey === true ? nanoid(24) : opts.idempotencyKey
  }
  let res: Response
  try {
    res = await fetch(url.toString(), {
      method,
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    })
  } catch {
    const queueable =
      opts.queueable ?? (method !== 'GET' && opts.auth !== false && opts.token === undefined)
    if (queueable && method !== 'GET') {
      try {
        await outboxAdd({
          method: method as 'POST' | 'PUT' | 'PATCH' | 'DELETE',
          url: url.toString(),
          body: opts.body,
          idempotencyKey: headers['Idempotency-Key'] ?? nanoid(24),
          label: opts.queueLabel ?? `${method} ${url.pathname}`,
        })
        window.dispatchEvent(new CustomEvent('cbcpoint:outbox-changed'))
      } catch {
        /* fall through to the network error */
      }
      throw new ApiError(0, 'OFFLINE_QUEUED', 'Saved offline — it will sync when you are back online.')
    }
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server. Check your connection.')
  }
  // Explicit-token calls (billing, invites) fail on their own: never refresh or
  // log out the session because a short-lived single-purpose token expired.
  if (res.status === 401 && opts.auth !== false && !opts.noAuthRedirect && opts.token === undefined) {
    if (!opts._retried && (await tryRefreshTokens())) {
      return apiFetch<T>(path, { ...opts, _retried: true })
    }
    unauthorizedHandler()
    throw new ApiError(401, 'UNAUTHORIZED', 'Your session expired. Please sign in again.')
  }
  const json = (await res.json().catch(() => null)) as unknown
  if (!res.ok) {
    const parsed = errorEnvelopeSchema.safeParse(json)
    if (parsed.success) throw new ApiError(res.status, parsed.data.error.code, parsed.data.message, parsed.data.error.details)
    // Non-2xx with a success envelope (e.g. 402 subscription-required login):
    // surface the payload in details instead of dropping it.
    const okParsed = successEnvelopeSchema.safeParse(json)
    if (okParsed.success) {
      throw new ApiError(res.status, 'NON_OK_RESULT', okParsed.data.message || `Request failed (${res.status})`, [
        okParsed.data.data,
      ])
    }
    throw new ApiError(res.status, 'HTTP_ERROR', `Request failed (${res.status})`)
  }
  const parsed = successEnvelopeSchema.safeParse(json)
  if (!parsed.success) throw new ApiError(res.status, 'BAD_ENVELOPE', 'Unexpected server response shape')
  return parsed.data.data as T
}

export async function uploadBytes(url: string, bytes: Blob, mimeType: string): Promise<void> {
  const res = await fetch(url, { method: 'PUT', headers: { 'Content-Type': mimeType }, body: bytes })
  if (!res.ok) throw new ApiError(res.status, 'UPLOAD_FAILED', 'File upload failed. Please retry.')
}
