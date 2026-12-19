import { onBeforeUnmount, ref, type Ref } from 'vue'
import { apiBaseUrl, getAuthToken } from '@/api/client'
import { useRealtimeStore } from '@/stores/realtime'

export type SocketHandler = (message: Record<string, unknown>) => void

export interface RealtimeSocket {
  connected: Ref<boolean>
  send: (payload: Record<string, unknown>) => boolean
  join: (room: string) => void
  leave: (room: string) => void
  disconnect: () => void
  reconnect: () => void
}

function wsBase(): string {
  const base = apiBaseUrl()
  if (!base) return window.location.origin.replace(/^http/, 'ws')
  return base.replace(/^http/, 'ws')
}

let socketSeq = 0

export interface SocketOptions {
  /** Logical channel name published to the realtime store (calls, chat, debate). */
  channel?: string
}

/**
 * Managed WebSocket with token auth, heartbeat, and backoff reconnect.
 * Framework-free factory: safe to own from a Pinia store. Components should
 * use {@link useRealtimeSocket} so the socket closes on unmount.
 */
export function createRealtimeSocket(
  path: string,
  onMessage: SocketHandler,
  opts: SocketOptions = {},
): RealtimeSocket {
  const connected = ref(false)
  const id = ++socketSeq
  let ws: WebSocket | null = null
  let pingTimer: ReturnType<typeof setInterval> | null = null
  let retryTimer: ReturnType<typeof setTimeout> | null = null
  let attempts = 0
  let closed = false
  let pendingJoins: string[] = []
  let releaseTrack: (() => void) | null = null

  function untrack() {
    releaseTrack?.()
    releaseTrack = null
  }

  function cleanup() {
    if (pingTimer) clearInterval(pingTimer)
    if (retryTimer) clearTimeout(retryTimer)
    pingTimer = null
    retryTimer = null
    if (ws) {
      ws.onopen = null
      ws.onmessage = null
      ws.onclose = null
      ws.onerror = null
      try {
        ws.close()
      } catch {
        /* already closed */
      }
      ws = null
    }
  }

  function connect() {
    if (closed) return
    const token = getAuthToken()
    if (!token) {
      retryTimer = setTimeout(connect, 3000)
      return
    }
    cleanup()
    try {
      ws = new WebSocket(`${wsBase()}${path}?token=${encodeURIComponent(token)}&sid=${id}`)
    } catch {
      scheduleReconnect()
      return
    }
    ws.onopen = () => {
      connected.value = true
      attempts = 0
      untrack()
      if (opts.channel) {
        try {
          releaseTrack = useRealtimeStore().trackChannel(opts.channel)
        } catch {
          /* store unavailable (tests) — socket still works */
        }
      }
      for (const room of pendingJoins) send({ type: 'join', room })
      pingTimer = setInterval(() => send({ type: 'ping' }), 25000)
    }
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as Record<string, unknown>
        if (msg.type === 'pong' || msg.type === 'welcome') return
        onMessage(msg)
      } catch {
        /* ignore malformed frames */
      }
    }
    ws.onclose = () => {
      connected.value = false
      untrack()
      scheduleReconnect()
    }
    ws.onerror = () => {
      try {
        ws?.close()
      } catch {
        /* ignore */
      }
    }
  }

  function scheduleReconnect() {
    if (closed) return
    attempts += 1
    const delay = Math.min(1000 * 2 ** Math.min(attempts, 6), 30000)
    retryTimer = setTimeout(connect, delay)
  }

  function send(payload: Record<string, unknown>): boolean {
    if (!ws || ws.readyState !== WebSocket.OPEN) return false
    try {
      ws.send(JSON.stringify(payload))
      return true
    } catch {
      return false
    }
  }

  function join(room: string) {
    if (!pendingJoins.includes(room)) pendingJoins.push(room)
    send({ type: 'join', room })
  }

  function leave(room: string) {
    pendingJoins = pendingJoins.filter((r) => r !== room)
    send({ type: 'leave', room })
  }

  function disconnect() {
    closed = true
    connected.value = false
    untrack()
    cleanup()
  }

  connect()
  return { connected, send, join, leave, disconnect, reconnect: connect }
}

/** Component-owned socket: identical to the factory but closes on unmount. */
export function useRealtimeSocket(
  path: string,
  onMessage: SocketHandler,
  opts: SocketOptions = {},
): RealtimeSocket {
  const socket = createRealtimeSocket(path, onMessage, opts)
  onBeforeUnmount(() => socket.disconnect())
  return socket
}
