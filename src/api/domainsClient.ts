import { nanoid } from 'nanoid'
import { z } from 'zod'
import { ApiError } from './client'

let tokenGetter: () => string | null = () => null
let unauthorizedHandler: () => void = () => {}

export function setDomainsTokenGetter(fn: () => string | null) {
  tokenGetter = fn
}

export function onDomainsUnauthorized(fn: () => void) {
  unauthorizedHandler = fn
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
  return (import.meta.env.VITE_DOMAINS_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || (import.meta.env.DEV ? '' : 'https://cbcpoint-infrastructure-api.tubnixventures.workers.dev')
}

export interface DomainsRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  query?: Record<string, string | number | undefined>
  body?: unknown
  auth?: boolean
  noAuthRedirect?: boolean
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
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the email service. Check your connection.')
  }
  if (res.status === 401 && opts.auth !== false && !opts.noAuthRedirect) {
    unauthorizedHandler()
    throw new ApiError(401, 'UNAUTHORIZED', 'Your session expired. Please sign in again.')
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
