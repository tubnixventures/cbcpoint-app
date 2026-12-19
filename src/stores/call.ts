import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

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
  const current = ref<ActiveCall | null>(null)
  const failure = ref<string | null>(null)

  const busy = computed(() => current.value !== null)
  const ringingIn = computed(() => current.value?.status === 'ringing' && current.value?.direction === 'in')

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

  return { current, failure, busy, ringingIn, setCall, setActive, clear, fail, clearFailure }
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
