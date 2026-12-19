import { ref } from 'vue'
import { callsApi } from '@/api/modules/connect'

function urlBase64ToBytes(base64: string): Uint8Array {
  const padded = base64.replace(/-/g, '+').replace(/_/g, '/')
  const bin = window.atob(padded + '='.repeat((4 - (padded.length % 4)) % 4))
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

const registered = ref(false)
const supported = ref(false)
let heartbeatTimer: ReturnType<typeof setInterval> | null = null

/** Registers Web Push (incoming-call wake) + presence heartbeat once per session. */
export function usePush() {
  async function register() {
    if (registered.value) return
    registered.value = true
    // Presence heartbeat keeps "online" fresh even without a socket.
    const beat = () => callsApi.heartbeat().catch(() => {})
    void beat()
    if (!heartbeatTimer) heartbeatTimer = setInterval(beat, 30000)

    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return
    supported.value = true
    try {
      if (Notification.permission === 'default') {
        await Notification.requestPermission().catch(() => 'denied')
      }
      if (Notification.permission !== 'granted') return
      const reg = await navigator.serviceWorker.ready
      let sub = await reg.pushManager.getSubscription()
      if (!sub) {
        const { publicKey } = await callsApi.vapidKey()
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToBytes(publicKey).buffer as ArrayBuffer,
        })
      }
      const json = sub.toJSON()
      await callsApi.savePushSubscription({
        endpoint: sub.endpoint,
        keys: { p256dh: json.keys?.p256dh ?? '', auth: json.keys?.auth ?? '' },
        userAgent: navigator.userAgent.slice(0, 300),
      })
    } catch {
      /* push stays unavailable; in-app ringing still works */
    }
  }

  return { register, supported }
}
