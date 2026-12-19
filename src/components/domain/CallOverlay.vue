<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { callActions, useCallStore } from '@/stores/call'
import UiAvatar from '@/components/ui/UiAvatar.vue'

const calls = useCallStore()
const actions = callActions()

const remoteVideo = ref<HTMLVideoElement | null>(null)
const localVideo = ref<HTMLVideoElement | null>(null)
const elapsed = ref('00:00')
let elapsedTimer: ReturnType<typeof setInterval> | null = null

const peer = computed(() => actions.peer())
const isVideo = computed(() => calls.current?.kind === 'video')
const remoteStream = computed(() => peer.value?.remoteStream.value ?? null)
const localStream = computed(() => peer.value?.localStream.value ?? null)

watch(remoteStream, (stream) => {
  if (remoteVideo.value) remoteVideo.value.srcObject = stream
})
watch(localStream, (stream) => {
  if (localVideo.value) localVideo.value.srcObject = stream
})

watch(
  () => calls.current?.status,
  (status) => {
    if (elapsedTimer) clearInterval(elapsedTimer)
    elapsedTimer = null
    if (status !== 'active' || !calls.current) {
      elapsed.value = '00:00'
      return
    }
    const started = calls.current.startedAt
    const tick = () => {
      const s = Math.max(0, Math.floor((Date.now() - started) / 1000))
      elapsed.value = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
    }
    tick()
    elapsedTimer = setInterval(tick, 1000)
  },
  { immediate: true },
)

const statusText = computed(() => {
  const call = calls.current
  if (!call) return ''
  if (call.status === 'ringing') return call.direction === 'in' ? 'Incoming call…' : 'Ringing…'
  return elapsed.value
})
</script>

<template>
  <div
    v-if="calls.current"
    class="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white"
    role="dialog"
    aria-label="Call"
  >
    <video
      v-if="isVideo"
      ref="remoteVideo"
      class="absolute inset-0 h-full w-full bg-slate-950 object-cover"
      autoplay
      playsinline
    />
    <div v-if="isVideo && localStream" class="absolute right-4 top-4 z-10 w-28 overflow-hidden rounded-xl border border-white/20 bg-slate-900 sm:w-40">
      <video ref="localVideo" class="h-20 w-full object-cover sm:h-28" autoplay playsinline muted />
    </div>

    <div class="relative z-10 flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center" :class="isVideo && remoteStream ? 'justify-end pb-40' : ''">
      <UiAvatar :name="calls.current.remoteName" size="lg" />
      <div>
        <p class="text-2xl font-semibold">{{ calls.current.remoteName }}</p>
        <p v-if="calls.current.remoteInstitution" class="mt-1 text-sm text-slate-300">
          {{ calls.current.remoteInstitution }}
        </p>
        <p class="mt-2 text-sm font-medium text-emerald-300">{{ statusText }}</p>
        <p class="mt-1 text-xs uppercase tracking-wider text-slate-400">
          {{ calls.current.kind === 'video' ? 'Video call' : 'Voice call' }} · peer-to-peer
        </p>
      </div>
    </div>

    <div class="relative z-10 flex items-center justify-center gap-4 px-6 pb-10 sm:gap-6">
      <template v-if="calls.current.status === 'ringing' && calls.current.direction === 'in'">
        <button
          type="button"
          class="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 shadow-lg transition hover:bg-red-600"
          aria-label="Decline"
          @click="actions.decline()"
        >
          <svg class="h-7 w-7 rotate-[135deg]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" /></svg>
        </button>
        <button
          type="button"
          class="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 shadow-lg transition hover:bg-emerald-600"
          aria-label="Answer"
          @click="actions.answer()"
        >
          <svg class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" /></svg>
        </button>
      </template>
      <template v-else>
        <button
          type="button"
          class="flex h-14 w-14 items-center justify-center rounded-full transition"
          :class="peer?.muted.value ? 'bg-red-500 hover:bg-red-600' : 'bg-white/15 hover:bg-white/25'"
          :aria-label="peer?.muted.value ? 'Unmute' : 'Mute'"
          @click="peer?.toggleMute()"
        >
          <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m12 7.5v-1.5a6 6 0 0 0-6-6M5.25 4.5 12 12m0 0 6.75 7.5M12 12 5.25 19.5" /></svg>
        </button>
        <button
          v-if="isVideo"
          type="button"
          class="flex h-14 w-14 items-center justify-center rounded-full transition"
          :class="peer?.videoOff.value ? 'bg-red-500 hover:bg-red-600' : 'bg-white/15 hover:bg-white/25'"
          aria-label="Toggle video"
          @click="peer?.toggleVideo()"
        >
          <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z" /></svg>
        </button>
        <button
          type="button"
          class="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 shadow-lg transition hover:bg-red-600"
          aria-label="End call"
          @click="actions.end()"
        >
          <svg class="h-7 w-7 rotate-[135deg]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" /></svg>
        </button>
      </template>
    </div>
  </div>
</template>
