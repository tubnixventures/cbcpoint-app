<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { callsApi } from '@/api/modules/connect'
import { useRealtimeSocket } from '@/composables/useRealtimeSocket'
import { usePeerCall } from '@/composables/usePeerCall'
import { usePush } from '@/composables/usePush'
import { useAuthStore } from '@/stores/auth'
import { useCallStore } from '@/stores/call'
import { useUiStore } from '@/stores/ui'

const router = useRouter()
const auth = useAuthStore()
const calls = useCallStore()
const ui = useUiStore()
const peer = usePeerCall()
const push = usePush()

void push.register()

const pendingOffer = ref<{ sdp: string; kind: 'voice' | 'video' } | null>(null)
const ringTimer = ref<ReturnType<typeof setTimeout> | null>(null)
let ringOsc: { ctx: AudioContext; stop: () => void } | null = null

function stopRingtone() {
  ringOsc?.stop()
  ringOsc = null
  if (navigator.vibrate) navigator.vibrate(0)
}

function startRingtone() {
  stopRingtone()
  try {
    if (navigator.vibrate) navigator.vibrate([400, 300, 400, 300, 800])
    const Ctx = window.AudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const gain = ctx.createGain()
    gain.gain.value = 0.08
    gain.connect(ctx.destination)
    let stopped = false
    const beep = (at: number, dur: number) => {
      if (stopped) return
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = 880
      osc.connect(gain)
      osc.start(at)
      osc.stop(at + dur)
    }
    const pattern = setInterval(() => {
      if (stopped) return
      const t = ctx.currentTime
      beep(t, 0.35)
      beep(t + 0.5, 0.35)
    }, 2000)
    const t0 = ctx.currentTime
    beep(t0, 0.35)
    beep(t0 + 0.5, 0.35)
    ringOsc = {
      ctx,
      stop: () => {
        stopped = true
        clearInterval(pattern)
        void ctx.close().catch(() => {})
      },
    }
  } catch {
    /* silent ringing */
  }
}

function clearRingTimer() {
  if (ringTimer.value) clearTimeout(ringTimer.value)
  ringTimer.value = null
}

async function hangupLocal(notify = true) {
  clearRingTimer()
  stopRingtone()
  peer.close()
  pendingOffer.value = null
  const call = calls.current
  calls.clear()
  if (notify && call) void router.push({ name: 'calls' }).catch(() => {})
}

function signalTo(roomId: string, to: string, payload: Record<string, unknown>) {
  socket.send({ type: 'signal', to, room: roomId, payload })
}

const socket = useRealtimeSocket('/v1/realtime/calls', async (msg) => {
  const type = String(msg.type ?? '')
  const me = auth.context?.userId ?? ''

  if (type === 'call.ring') {
    const call = msg.call as Record<string, unknown>
    const callId = String(call.id ?? '')
    if (calls.busy) {
      // Busy: auto-decline so the caller is told promptly.
      await callsApi.decline(callId).catch(() => {})
      return
    }
    socket.join(String(call.roomId ?? `call:${callId}`))
    calls.setCall({
      id: callId,
      roomId: String(call.roomId ?? `call:${callId}`),
      kind: (call.kind as 'voice' | 'video') ?? 'voice',
      remoteUserId: String(call.callerUserId ?? ''),
      remoteName: String(call.callerName ?? 'Unknown caller'),
      remoteInstitution: String(call.callerInstitutionName ?? ''),
      direction: 'in',
      status: 'ringing',
      startedAt: Date.now(),
    })
    startRingtone()
    const timeout = (Number(call.ringTimeoutSeconds) || 45) * 1000
    clearRingTimer()
    ringTimer.value = setTimeout(() => {
      void hangupLocal(false)
      ui.notify('info', 'Missed call recorded.')
    }, timeout + 5000)
    return
  }

  if (type === 'call.accepted' && calls.current) {
    clearRingTimer()
    stopRingtone()
    calls.setActive()
    const call = calls.current
    try {
      await peer.startCall(call.remoteUserId, call.kind, {
        onSignal: (payload) => signalTo(call.roomId, call.remoteUserId, payload),
        onRemoteStream: () => {},
        onEnded: () => void hangupLocal(false),
      })
    } catch (err) {
      ui.notify('error', err instanceof Error ? err.message : 'Microphone unavailable.')
      await callsApi.end(call.id).catch(() => {})
      await hangupLocal(false)
    }
    return
  }

  if (type === 'signal' && calls.current && String(msg.from ?? '') === calls.current.remoteUserId) {
    const payload = (msg.payload ?? {}) as Record<string, unknown>
    if (payload.kind === 'offer' && typeof payload.sdp === 'string') {
      pendingOffer.value = { sdp: payload.sdp, kind: (payload.callKind as 'voice' | 'video') ?? 'voice' }
      if (calls.current.direction === 'in' && calls.current.status === 'active') {
        await peer.answerCall(calls.current.remoteUserId, pendingOffer.value.kind, pendingOffer.value.sdp, {
          onSignal: (p) => signalTo(calls.current!.roomId, calls.current!.remoteUserId, p),
          onRemoteStream: () => {},
          onEnded: () => void hangupLocal(false),
        }).catch(() => {})
      }
      return
    }
    await peer.handleSignal(payload)
    return
  }

  if ((type === 'call.declined' || type === 'call.ended' || type === 'call.cancelled') && calls.current) {
    const callId = String((msg as Record<string, unknown>).callId ?? '')
    if (!callId || callId === calls.current.id) {
      if (type === 'call.declined' && calls.current.direction === 'out') ui.notify('info', 'Call declined.')
      if (type === 'call.ended') ui.notify('info', 'Call ended.')
      await hangupLocal(false)
    }
    return
  }

  if (type === 'call.missed' && !calls.current) {
    ui.notify('info', 'You missed a call.')
  }
  void me
})

async function answerIncoming() {
  const call = calls.current
  if (!call || call.direction !== 'in') return
  clearRingTimer()
  stopRingtone()
  try {
    await callsApi.answer(call.id)
    calls.setActive()
    // The offer usually arrives before the user taps answer; wait briefly if not.
    for (let i = 0; i < 20 && !pendingOffer.value; i++) {
      await new Promise((resolve) => setTimeout(resolve, 250))
    }
    const offer = pendingOffer.value
    if (offer && calls.current?.id === call.id) {
      await peer.answerCall(call.remoteUserId, offer.kind, offer.sdp, {
        onSignal: (p) => signalTo(call.roomId, call.remoteUserId, p),
        onRemoteStream: () => {},
        onEnded: () => void hangupLocal(false),
      })
    }
    // If the offer still hasn't arrived, the signal handler answers on arrival.
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not answer the call.')
    await hangupLocal(false)
  }
}

async function declineIncoming() {
  const call = calls.current
  if (!call) return
  await callsApi.decline(call.id).catch(() => {})
  await hangupLocal(false)
}

async function endOutgoing() {
  const call = calls.current
  if (!call) return
  if (call.status === 'ringing' && call.direction === 'out') {
    await callsApi.cancel(call.id).catch(() => {})
    ui.notify('info', 'No answer — missed call recorded.')
  } else {
    await callsApi.end(call.id).catch(() => {})
  }
  peer.close()
  await hangupLocal(false)
}

// Expose actions to the overlay + views via the store instance.
;(calls as unknown as { _answer: () => Promise<void> })._answer = answerIncoming
;(calls as unknown as { _decline: () => Promise<void> })._decline = declineIncoming
;(calls as unknown as { _end: () => Promise<void> })._end = endOutgoing
;(calls as unknown as { _peer: typeof peer })._peer = peer
;(calls as unknown as { _joinRoom: (roomId: string) => void })._joinRoom = (roomId: string) => socket.join(roomId)

onBeforeUnmount(() => {
  clearRingTimer()
  stopRingtone()
  peer.close()
})
</script>

<template>
  <!-- Invisible manager: owns the signaling socket, ringtone, and peer lifecycle. -->
  <span class="hidden" aria-hidden="true" />
</template>
