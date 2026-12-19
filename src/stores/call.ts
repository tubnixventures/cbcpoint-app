import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { callsApi } from '@/api/modules/connect'
import { useAuthStore } from '@/stores/auth'

export interface ActiveCall {
  id: string
  roomId: string
  kind: 'voice' | 'video'
  remoteUserId: string
  remoteName: string
  remoteInstitution?: string
  direction: 'in' | 'out'
  status: 'ringing' | 'active'
  startedAt: number
}

export const useCallStore = defineStore('call', () => {
  const auth = useAuthStore()

  const current = ref<ActiveCall | null>(null)
  const failure = ref<string | null>(null)
  const contacts = ref<Array<Record<string, unknown>>>([])
  const history = ref<Array<Record<string, unknown>>>([])
  const directoryLoaded = ref(false)
  const directoryLoading = ref(false)

  const busy = computed(() => current.value !== null)
  const ringingIn = computed(() => current.value?.status === 'ringing' && current.value?.direction === 'in')
  const me = computed(() => auth.context?.userId ?? '')
  const missed = computed(() =>
    history.value.filter((h) => h.status === 'missed' && String(h.calleeUserId) === me.value),
  )
  const missedCount = computed(() => missed.value.length)

  function setCall(call: ActiveCall) {
    current.value = call
    failure.value = null
  }

  function setActive() {
    if (current.value) current.value = { ...current.value, status: 'active', startedAt: Date.now() }
  }

  function clear() {
    current.value = null
  }

  function fail(message: string) {
    current.value = null
    failure.value = message
  }

  function clearFailure() {
    failure.value = null
  }

  async function fetchDirectory(): Promise<void> {
    if (directoryLoading.value) return
    directoryLoading.value = true
    try {
      const [c, h] = await Promise.all([callsApi.contacts(), callsApi.history({ limit: '100' })])
      contacts.value = c
      history.value = h
      directoryLoaded.value = true
    } finally {
      directoryLoading.value = false
    }
  }

  async function ensureDirectory(): Promise<void> {
    if (directoryLoaded.value) return
    try {
      await fetchDirectory()
    } catch {
      /* views retry on mount */
    }
  }

  function $reset() {
    current.value = null
    failure.value = null
    contacts.value = []
    history.value = []
    directoryLoaded.value = false
    directoryLoading.value = false
  }

  return {
    current,
    failure,
    contacts,
    history,
    directoryLoaded,
    directoryLoading,
    busy,
    ringingIn,
    me,
    missed,
    missedCount,
    setCall,
    setActive,
    clear,
    fail,
    clearFailure,
    fetchDirectory,
    ensureDirectory,
    $reset,
  }
})

type PeerHandle = {
  localStream: { value: MediaStream | null }
  remoteStream: { value: MediaStream | null }
  muted: { value: boolean }
  videoOff: { value: boolean }
  toggleMute: () => boolean
  toggleVideo: () => boolean
}

interface CallManagerHooks {
  _answer?: () => Promise<void>
  _decline?: () => Promise<void>
  _end?: () => Promise<void>
  _peer?: PeerHandle
  _joinRoom?: (roomId: string) => void
}

/** Actions wired by CallManager (mounted once in AppShell). */
export function callActions() {
  const store = useCallStore() as unknown as CallManagerHooks
  return {
    answer: () => store._answer?.(),
    decline: () => store._decline?.(),
    end: () => store._end?.(),
    peer: () => store._peer,
    joinRoom: (roomId: string) => store._joinRoom?.(roomId),
  }
}
