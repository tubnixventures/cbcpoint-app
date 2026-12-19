import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { peopleApi } from '@/api/modules/people'

/**
 * Live connection health plus the cross-cutting badge feeds (notifications).
 * Chat unread lives in the chat store, missed calls in the call store.
 */
export const useRealtimeStore = defineStore('realtime', () => {
  const channelCounts = ref<Record<string, number>>({})
  const notifications = ref<Array<Record<string, unknown>>>([])
  const notificationsLoaded = ref(false)
  const notificationsLoading = ref(false)

  const liveChannels = computed(() =>
    Object.entries(channelCounts.value)
      .filter(([, n]) => n > 0)
      .map(([name]) => name),
  )
  const callsLive = computed(() => (channelCounts.value.calls ?? 0) > 0)

  const unreadNotifications = computed(() =>
    notifications.value.filter((n) => n.readAt === null || n.readAt === undefined || n.readAt === ''),
  )
  const unreadNotificationCount = computed(() => unreadNotifications.value.length)

  /** Ref-counted: the same channel can back several sockets at once. */
  function trackChannel(name: string): () => void {
    channelCounts.value[name] = (channelCounts.value[name] ?? 0) + 1
    let released = false
    return () => {
      if (released) return
      released = true
      channelCounts.value[name] = Math.max(0, (channelCounts.value[name] ?? 1) - 1)
    }
  }

  async function refreshNotifications(): Promise<void> {
    if (notificationsLoading.value) return
    notificationsLoading.value = true
    try {
      notifications.value = await peopleApi.notifications({ limit: '50' })
      notificationsLoaded.value = true
    } catch {
      /* badge shows last known state */
    } finally {
      notificationsLoading.value = false
    }
  }

  async function ensureNotifications(): Promise<void> {
    if (notificationsLoaded.value) return
    await refreshNotifications()
  }

  async function markRead(id: string): Promise<void> {
    await peopleApi.markNotificationRead(id)
    const row = notifications.value.find((n) => String(n.id) === id)
    if (row) row.readAt = new Date().toISOString()
  }

  function $reset() {
    channelCounts.value = {}
    notifications.value = []
    notificationsLoaded.value = false
    notificationsLoading.value = false
  }

  return {
    channelCounts,
    liveChannels,
    callsLive,
    notifications,
    notificationsLoaded,
    notificationsLoading,
    unreadNotificationCount,
    trackChannel,
    refreshNotifications,
    ensureNotifications,
    markRead,
    $reset,
  }
})
