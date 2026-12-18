/**
 * Offline outbox + read cache, backed by IndexedDB (no dependencies).
 * Mutations that fail with a network error are persisted here and replayed
 * in order when connectivity returns. Each item keeps a stable idempotency
 * key so replays never double-apply on the server.
 */
export interface OutboxItem {
  id: string
  createdAt: number
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  url: string
  body?: unknown
  idempotencyKey: string
  label: string
  attempts: number
  lastError?: string
}

const DB_NAME = 'cbcpoint-pwa'
const DB_VERSION = 1
const OUTBOX_STORE = 'outbox'
const CACHE_STORE = 'read-cache'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(OUTBOX_STORE)) {
        db.createObjectStore(OUTBOX_STORE, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(CACHE_STORE)) {
        db.createObjectStore(CACHE_STORE, { keyPath: 'key' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function tx<T>(store: string, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode)
        const request = run(t.objectStore(store))
        request.onsuccess = () => {
          resolve(request.result)
          db.close()
        }
        request.onerror = () => {
          reject(request.error)
          db.close()
        }
      }),
  )
}

export function newOutboxId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `ob_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e9).toString(36)}`
}

export async function outboxAdd(item: Omit<OutboxItem, 'id' | 'createdAt' | 'attempts'>): Promise<OutboxItem> {
  const full: OutboxItem = {
    ...item,
    id: newOutboxId(),
    createdAt: Date.now(),
    attempts: 0,
  }
  await tx(OUTBOX_STORE, 'readwrite', (s) => s.put(full))
  return full
}

export async function outboxList(): Promise<OutboxItem[]> {
  const items = await tx<OutboxItem[]>(OUTBOX_STORE, 'readonly', (s) => s.getAll())
  return (items ?? []).sort((a, b) => a.createdAt - b.createdAt)
}

export async function outboxRemove(id: string): Promise<void> {
  await tx(OUTBOX_STORE, 'readwrite', (s) => s.delete(id))
}

export async function outboxMarkAttempt(id: string, lastError: string): Promise<void> {
  const item = await tx<OutboxItem | undefined>(OUTBOX_STORE, 'readonly', (s) => s.get(id))
  if (!item) return
  await tx(OUTBOX_STORE, 'readwrite', (s) =>
    s.put({ ...item, attempts: item.attempts + 1, lastError }),
  )
}

export async function outboxCount(): Promise<number> {
  const items = await outboxList()
  return items.length
}

export interface CachedRead<T = unknown> {
  key: string
  savedAt: number
  data: T
}

export async function cacheRead<T>(key: string, data: T): Promise<void> {
  try {
    await tx(CACHE_STORE, 'readwrite', (s) => s.put({ key, savedAt: Date.now(), data }))
  } catch {
    /* cache is best-effort */
  }
}

export async function readCached<T>(key: string, maxAgeMs = 7 * 24 * 3600 * 1000): Promise<T | null> {
  try {
    const row = await tx<CachedRead<T> | undefined>(CACHE_STORE, 'readonly', (s) => s.get(key))
    if (!row || Date.now() - row.savedAt > maxAgeMs) return null
    return row.data
  } catch {
    return null
  }
}
