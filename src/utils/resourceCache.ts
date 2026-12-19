/** Tiny TTL cache so stable reads survive route changes without refetching. */

interface CacheEntry {
  at: number
  data: unknown
}

const cache = new Map<string, CacheEntry>()

export const DEFAULT_RESOURCE_TTL_MS = 5 * 60 * 1000

export function resourceCacheGet<T>(key: string): T | undefined {
  const entry = cache.get(key)
  return entry === undefined ? undefined : (entry.data as T)
}

export function resourceCacheFresh(key: string, ttlMs: number = DEFAULT_RESOURCE_TTL_MS): boolean {
  const entry = cache.get(key)
  if (!entry) return false
  return Date.now() - entry.at < ttlMs
}

export function resourceCacheSet(key: string, data: unknown): void {
  cache.set(key, { at: Date.now(), data })
}

/** Drop one key or a whole namespace (`institutions` clears `institutions:branches`). */
export function invalidateResource(prefix: string): void {
  for (const key of cache.keys()) {
    if (key === prefix || key.startsWith(`${prefix}:`)) cache.delete(key)
  }
}

export function clearResourceCache(): void {
  cache.clear()
}
