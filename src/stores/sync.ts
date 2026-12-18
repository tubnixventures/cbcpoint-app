import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { nanoid } from 'nanoid'
import { getAuthToken } from '@/api/client'
import {
  outboxCount,
  outboxList,
  outboxMarkAttempt,
  outboxRemove,
  type OutboxItem,
} from '@/pwa/outbox'

async function requestBackgroundSync(): Promise<void> {
  try {
    const reg = await navigator.serviceWorker?.ready
    const sync = (reg as unknown as { sync?: { register: (tag: string) => Promise<void> } })?.sync
    if (sync) await sync.register('cbcpoint-outbox')
  } catch {
    /* background sync unsupported — online events still flush */
  }
}

export const useSyncStore = defineStore('sync', () => {
  const online = ref(typeof navigator === 'undefined' ? true : navigator.onLine)
  const pending = ref(0)
  const failed = ref<OutboxItem[]>([])
  const flushing = ref(false)
  const lastSyncAt = ref<string | null>(null)
  const lastError = ref<string | null>(null)
  const swUpdateReady = ref(false)

  const hasPending = computed(() => pending.value > 0)

  async function refresh(): Promise<void> {
    try {
      const items = await outboxList()
      pending.value = items.length
      failed.value = items.filter((i) => i.attempts > 0 && i.lastError)
    } catch {
      pending.value = 0
      failed.value = []
    }
  }

  /** Replay queued mutations in order with the current session token. */
  async function flush(): Promise<{ synced: number; failed: number }> {
    if (flushing.value) return { synced: 0, failed: 0 }
    const token = getAuthToken()
    if (!token) {
      await refresh()
      return { synced: 0, failed: 0 }
    }
    flushing.value = true
    lastError.value = null
    let synced = 0
    let failedCount = 0
    try {
      const items = await outboxList()
      for (const item of items) {
        let res: Response
        try {
          res = await fetch(item.url, {
            method: item.method,
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
              'Idempotency-Key': item.idempotencyKey,
              'X-Request-Id': `sync_${nanoid(12)}`,
            },
            body: item.body === undefined ? undefined : JSON.stringify(item.body),
          })
        } catch {
          lastError.value = 'Still offline — will retry automatically.'
          break
        }
        if (res.status === 401) {
          lastError.value = 'Session expired — sign in again to finish syncing.'
          break
        }
        if (res.ok) {
          await outboxRemove(item.id)
          synced += 1
          continue
        }
        const json = (await res.json().catch(() => null)) as {
          message?: string
          error?: { message?: string }
        } | null
        const message = json?.message ?? json?.error?.message ?? `Server rejected (${res.status})`
        await outboxMarkAttempt(item.id, message)
        failedCount += 1
      }
      lastSyncAt.value = new Date().toISOString()
    } finally {
      flushing.value = false
      await refresh()
      await requestBackgroundSync()
    }
    return { synced, failed: failedCount }
  }

  function handleOnline() {
    online.value = true
    void flush()
  }
  function handleOffline() {
    online.value = false
  }
  function handleOutboxChanged() {
    void refresh()
    void requestBackgroundSync()
  }
  function handleSwMessage(event: MessageEvent) {
    const data = event.data as { type?: string } | null
    if (data?.type === 'CBC_OUTBOX_FLUSH') void flush()
    if (data?.type === 'CBC_SW_UPDATED') swUpdateReady.value = true
  }

  let started = false
  function init() {
    if (started || typeof window === 'undefined') return
    started = true
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    window.addEventListener('cbcpoint:outbox-changed', handleOutboxChanged)
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage)
      if (navigator.onLine) void flush()
      else void refresh()
    } else {
      void refresh()
    }
  }

  async function applySwUpdate(): Promise<void> {
    const reg = await navigator.serviceWorker?.getRegistration()
    const waiting = reg?.waiting
    if (waiting) {
      waiting.postMessage({ type: 'CBC_SKIP_WAITING' })
      window.location.reload()
    } else {
      window.location.reload()
    }
  }

  return {
    online,
    pending,
    failed,
    flushing,
    lastSyncAt,
    lastError,
    swUpdateReady,
    hasPending,
    init,
    refresh,
    flush,
    applySwUpdate,
  }
})
