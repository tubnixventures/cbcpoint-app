import { onMounted, ref } from 'vue'
import {
  DEFAULT_RESOURCE_TTL_MS,
  resourceCacheFresh,
  resourceCacheGet,
  resourceCacheSet,
} from '@/utils/resourceCache'

export interface ResourceOptions {
  immediate?: boolean
  /**
   * Stable key for cross-mount caching (stale-while-revalidate). Only use when
   * the fetcher takes no search/filter arguments — cached data ignores them.
   */
  cacheKey?: string
  ttlMs?: number
}

/** Reactive loader for a single fetch: lists, details, readiness. */
export function useResource<T>(fetcher: () => Promise<T>, opts: ResourceOptions = {}) {
  const data = ref<T | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function load(): Promise<void> {
    let quiet = false
    if (opts.cacheKey) {
      const cached = resourceCacheGet<T>(opts.cacheKey)
      if (cached !== undefined) {
        data.value = cached
        quiet = true
        if (resourceCacheFresh(opts.cacheKey, opts.ttlMs ?? DEFAULT_RESOURCE_TTL_MS)) return
      }
    }
    if (!quiet) {
      loading.value = true
      error.value = null
    }
    try {
      const fresh = await fetcher()
      data.value = fresh
      if (opts.cacheKey) resourceCacheSet(opts.cacheKey, fresh)
    } catch (err) {
      if (!quiet || data.value == null) error.value = (err as Error).message
    } finally {
      loading.value = false
    }
  }

  if (opts.immediate !== false) {
    onMounted(load)
  }

  return { data, loading, error, reload: load }
}

/** Safe cell renderer for loose backend records. */
export function cell(row: Record<string, unknown>, key: string, fallback = '—'): string {
  const v = row[key]
  if (v === null || v === undefined || v === '') return fallback
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}
