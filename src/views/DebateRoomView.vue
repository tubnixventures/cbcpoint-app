<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { callsApi, connectApi } from '@/api/modules/connect'
import { useRealtimeSocket } from '@/composables/useRealtimeSocket'
import { useSfu } from '@/composables/useSfu'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import UiAvatar from '@/components/ui/UiAvatar.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiModal from '@/components/ui/UiModal.vue'

const route = useRoute()
const auth = useAuthStore()
const ui = useUiStore()
const roomId = String(route.params.roomId)

const room = ref<Record<string, unknown> | null>(null)
const as = ref<'panel' | 'spectator'>('spectator')
const mySeat = ref<Record<string, unknown> | null>(null)
const loading = ref(true)
const showSeat = ref(false)
const seatForm = ref({ userId: '', role: 'proposer', side: 'proposition' })
const contacts = ref<Array<Record<string, unknown>>>([])
const sfu = useSfu(roomId)
const mediaError = ref<string | null>(null)
const localVideo = ref<HTMLVideoElement | null>(null)

const me = computed(() => auth.context?.userId ?? '')
const panel = computed(() => (room.value?.panel as Array<Record<string, unknown>>) ?? [])
const isSpeaker = computed(
  () => String(mySeat.value?.role ?? '') === 'speaker' || String(room.value?.createdByUserId ?? '') === me.value,
)
const floorHolder = computed(() => {
  const holderId = String(room.value?.floorHolderUserId ?? '')
  return panel.value.find((s) => String(s.userId) === holderId) ?? null
})
const canPublish = computed(() => Boolean(mySeat.value) && as.value === 'panel')
const publishers = computed(() => panel.value.filter((s) => s.canPublish && s.sfuSessionId))

watch(
  () => sfu.localStream.value,
  (stream) => {
    if (localVideo.value) localVideo.value.srcObject = stream
  },
)

function attachRemote(el: HTMLVideoElement | null, userId: string) {
  if (!el) return
  const track = sfu.remotes.value.find((r) => r.userId === userId)
  if (track) el.srcObject = track.stream
}

let socket: ReturnType<typeof useRealtimeSocket> | null = null

async function refresh() {
  try {
    const [detail, join] = await Promise.all([connectApi.debate(roomId), connectApi.debateJoin(roomId)])
    room.value = detail
    as.value = (join.as as 'panel' | 'spectator') ?? 'spectator'
    mySeat.value = (join.seat as Record<string, unknown> | null) ?? null
    // Subscribe to any publishers we aren't watching yet.
    for (const pub of publishers.value) {
      if (String(pub.userId) === me.value) continue
      await sfu.subscribe({
        userId: String(pub.userId),
        name: String(pub.name),
        role: String(pub.role),
        sessionId: String(pub.sfuSessionId),
      }).catch((err: unknown) => {
        mediaError.value = err instanceof Error ? err.message : 'Could not subscribe to media.'
      })
    }
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not load debate.')
  } finally {
    loading.value = false
  }
}

function connectSocket() {
  socket?.disconnect()
  socket = useRealtimeSocket('/v1/realtime/calls', (msg) => {
    const type = String(msg.type ?? '')
    if (type === 'debate.floor' || type === 'debate.status' || type === 'debate.panel') {
      void refresh()
    } else if (type === 'debate.mute' && String(msg.userId) === me.value) {
      sfu.setMuted(Boolean(msg.muted))
      ui.notify('info', msg.muted ? 'The speaker muted you.' : 'The speaker unmuted you.')
    } else if (type === 'debate.publishers') {
      void refresh()
    }
  })
  socket.join(`debate:${roomId}`)
}

async function goLive() {
  try {
    await connectApi.debateStart(roomId)
    ui.notify('success', 'Debate is live.')
    void refresh()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not start.')
  }
}

async function endDebate() {
  try {
    await connectApi.debateEnd(roomId, {})
    ui.notify('info', 'Debate ended.')
    void refresh()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not end.')
  }
}

async function setFloorMode(mode: string) {
  try {
    await connectApi.debateFloor(roomId, { mode })
    void refresh()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not change floor.')
  }
}

async function grantFloor(userId: string | null, side?: string) {
  try {
    await connectApi.debateFloor(roomId, { holderUserId: userId, side: side ?? null })
    void refresh()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not grant floor.')
  }
}

async function toggleMuteSeat(seat: Record<string, unknown>) {
  try {
    await connectApi.debateMute(roomId, { userId: String(seat.userId), muted: !seat.muted })
    void refresh()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not change mute.')
  }
}

async function assignSeat() {
  if (!seatForm.value.userId) {
    ui.notify('error', 'Pick a panelist first.')
    return
  }
  try {
    await connectApi.debateSeat(roomId, { ...seatForm.value })
    ui.notify('success', 'Panel seat assigned.')
    showSeat.value = false
    seatForm.value = { userId: '', role: 'proposer', side: 'proposition' }
    void refresh()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not assign seat (max 4 publishers).')
  }
}

async function removeSeat(userId: string) {
  try {
    await connectApi.debateUnseat(roomId, userId)
    void refresh()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not remove seat.')
  }
}

async function startPublishing() {
  mediaError.value = null
  try {
    await sfu.publish()
  } catch (err) {
    mediaError.value = err instanceof Error ? err.message : 'Camera/microphone unavailable.'
  }
}

async function loadContacts() {
  try {
    contacts.value = await callsApi.contacts()
  } catch {
    contacts.value = []
  }
}

watch(showSeat, (open) => {
  if (open) void loadContacts()
})

onBeforeUnmount(() => {
  socket?.disconnect()
  void sfu.close()
})

void refresh()
connectSocket()
</script>

<template>
  <div class="space-y-4">
    <p v-if="loading" class="py-10 text-center text-sm text-slate-400">Loading debate…</p>
    <template v-else-if="room">
      <div class="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Motion</p>
            <h1 class="mt-1 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">{{ room.motion }}</h1>
            <p class="mt-1 text-xs capitalize text-slate-500">
              {{ room.format }} · {{ room.floorMode }} floor · {{ panel.length }}/4 panel · {{ room.spectatorCount }} watching ·
              {{ as === 'panel' ? 'you are on the panel' : 'you are spectating' }}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <UiBadge :tone="room.status === 'live' ? 'green' : room.status === 'ended' ? 'slate' : 'amber'">{{ room.status }}</UiBadge>
            <UiButton v-if="room.status === 'lobby' && isSpeaker" variant="primary" @click="goLive">Go live</UiButton>
            <UiButton v-if="room.status === 'live' && isSpeaker" variant="danger" @click="endDebate">End</UiButton>
          </div>
        </div>
        <div v-if="room.status === 'live'" class="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm">
          <template v-if="room.floorMode === 'open'">
            <span class="font-semibold text-emerald-700">Open floor</span>
            <span class="text-slate-500"> — proposer and opposer may argue at the same time.</span>
          </template>
          <template v-else-if="floorHolder">
            <span class="font-semibold text-slate-700">Floor: {{ floorHolder.name }}</span>
            <span class="text-slate-500"> ({{ floorHolder.side ?? floorHolder.role }})</span>
          </template>
          <template v-else>
            <span class="text-slate-500">Controlled floor — the speaker has not granted it to anyone yet.</span>
          </template>
        </div>
        <p v-if="room.mediaMode === 'text_only'" class="mt-2 text-xs text-amber-700">
          Live media is not configured on this deployment — follow the panel and floor here; publish stays disabled.
        </p>
        <p v-if="mediaError" class="mt-2 text-xs text-red-600">{{ mediaError }}</p>
      </div>

      <!-- Stage -->
      <div class="grid gap-3 sm:grid-cols-2">
        <div
          v-for="seat in panel"
          :key="String(seat.userId)"
          class="overflow-hidden rounded-2xl border bg-slate-950 text-white"
          :class="String(room.floorHolderUserId ?? '') === String(seat.userId) ? 'border-emerald-400' : 'border-slate-800'"
        >
          <div class="relative aspect-video bg-slate-900">
            <video
              v-if="String(seat.userId) === me && sfu.localStream.value"
              ref="localVideo"
              class="absolute inset-0 h-full w-full object-cover"
              autoplay
              playsinline
              muted
            />
            <video
              v-else-if="sfu.remotes.value.some((r) => r.userId === String(seat.userId))"
              :ref="(el) => attachRemote(el as HTMLVideoElement | null, String(seat.userId))"
              class="absolute inset-0 h-full w-full object-cover"
              autoplay
              playsinline
            />
            <div v-else class="absolute inset-0 flex items-center justify-center">
              <UiAvatar :name="String(seat.name)" size="lg" />
            </div>
            <span class="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold capitalize">
              {{ seat.role }}{{ seat.side ? ` · ${seat.side === 'proposition' ? 'proposer' : 'opposer'}` : '' }}
            </span>
            <span v-if="seat.muted" class="absolute right-2 top-2 rounded-full bg-red-500/90 px-2 py-0.5 text-[11px] font-bold">Muted</span>
          </div>
          <div class="flex items-center gap-2 bg-slate-900 px-3 py-2">
            <p class="min-w-0 flex-1 truncate text-sm font-medium">{{ seat.name }}{{ String(seat.userId) === me ? ' (you)' : '' }}</p>
            <template v-if="isSpeaker && room.status === 'live'">
              <UiButton variant="ghost" @click="grantFloor(String(seat.userId), seat.side ? String(seat.side) : undefined)">Floor</UiButton>
              <UiButton variant="ghost" @click="toggleMuteSeat(seat)">{{ seat.muted ? 'Unmute' : 'Mute' }}</UiButton>
              <UiButton variant="ghost" @click="removeSeat(String(seat.userId))">Drop</UiButton>
            </template>
          </div>
        </div>
        <div v-if="!panel.length" class="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 sm:col-span-2">
          No panel yet — the speaker adds up to 4 active publishers.
        </div>
      </div>

      <!-- Controls -->
      <div class="flex flex-wrap items-center gap-2">
        <UiButton v-if="isSpeaker" variant="secondary" @click="showSeat = true">Manage panel</UiButton>
        <template v-if="isSpeaker && room.status === 'live'">
          <UiButton variant="ghost" @click="setFloorMode(room.floorMode === 'open' ? 'controlled' : 'open')">
            Switch to {{ room.floorMode === 'open' ? 'controlled' : 'open' }} floor
          </UiButton>
          <UiButton v-if="room.floorMode === 'controlled'" variant="ghost" @click="grantFloor(null)">Release floor</UiButton>
        </template>
        <template v-if="canPublish && room.status === 'live' && room.mediaMode === 'sfu'">
          <UiButton v-if="!sfu.publishing.value" variant="primary" @click="startPublishing">Go live (camera + mic)</UiButton>
          <template v-else>
            <UiButton variant="ghost" @click="sfu.setMuted(!sfu.muted.value)">{{ sfu.muted.value ? 'Unmute me' : 'Mute me' }}</UiButton>
            <UiButton variant="danger" @click="sfu.stopPublishing()">Stop publishing</UiButton>
          </template>
        </template>
      </div>
    </template>

    <UiModal v-if="showSeat" title="Assign panel seat" @close="showSeat = false">
      <div class="grid gap-3">
        <UiSelect
          label="Person" :model-value="seatForm.userId"
          :options="contacts.map((c) => ({ value: String(c.userId), label: `${c.name} (${c.kind})` }))"
          @update:model-value="seatForm.userId = $event"
        />
        <UiSelect
          label="Role" :model-value="seatForm.role"
          :options="['speaker', 'secretary', 'chief_whip', 'proposer', 'opposer'].map((r) => ({ value: r, label: r }))"
          @update:model-value="seatForm.role = $event"
        />
        <UiSelect
          v-if="seatForm.role === 'proposer' || seatForm.role === 'opposer'"
          label="Side" :model-value="seatForm.side"
          :options="[{ value: 'proposition', label: 'Proposition' }, { value: 'opposition', label: 'Opposition' }]"
          @update:model-value="seatForm.side = $event"
        />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showSeat = false">Cancel</UiButton>
        <UiButton variant="primary" @click="assignSeat">Assign</UiButton>
      </template>
    </UiModal>
  </div>
</template>
