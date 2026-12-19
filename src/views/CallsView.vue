<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { callsApi } from '@/api/modules/connect'
import { callActions, useCallStore } from '@/stores/call'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiAvatar from '@/components/ui/UiAvatar.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiEmpty from '@/components/ui/UiEmpty.vue'
import UiInput from '@/components/ui/UiInput.vue'

const route = useRoute()
const auth = useAuthStore()
const calls = useCallStore()
const actions = callActions()
const ui = useUiStore()

const tab = ref('contacts')
const contacts = ref<Array<Record<string, unknown>>>([])
const history = ref<Array<Record<string, unknown>>>([])
const loading = ref(false)
const search = ref('')
const ringTimer = ref<ReturnType<typeof setTimeout> | null>(null)

const me = computed(() => auth.context?.userId ?? '')
const missed = computed(() => history.value.filter((h) => h.status === 'missed' && String(h.calleeUserId) === me.value))
const filteredContacts = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return contacts.value
  return contacts.value.filter((c) => String(c.name ?? '').toLowerCase().includes(q))
})

function otherParty(h: Record<string, unknown>): { name: string; institution?: string; outgoing: boolean } {
  const outgoing = String(h.callerUserId) === me.value
  return {
    name: String(outgoing ? h.calleeName : h.callerName),
    institution: String((outgoing ? h.calleeInstitutionName : h.callerInstitutionName) ?? ''),
    outgoing,
  }
}

async function load() {
  loading.value = true
  try {
    const [c, h] = await Promise.all([callsApi.contacts(), callsApi.history({ limit: '100' })])
    contacts.value = c
    history.value = h
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not load contacts.')
  } finally {
    loading.value = false
  }
}

async function startCall(contact: Record<string, unknown>, kind: 'voice' | 'video') {
  if (calls.busy) {
    ui.notify('error', 'Finish the current call first.')
    return
  }
  try {
    const res = await callsApi.start({ calleeUserId: String(contact.userId), kind })
    if (res.status === 'unreachable') {
      ui.notify('error', 'User unreachable, try again later.')
      void load()
      return
    }
    actions.joinRoom(String(res.roomId))
    calls.setCall({
      id: String(res.id),
      roomId: String(res.roomId),
      kind,
      remoteUserId: String(contact.userId),
      remoteName: String(contact.name ?? res.calleeName ?? 'Contact'),
      remoteInstitution: String(contact.institutionName ?? res.calleeInstitutionName ?? ''),
      direction: 'out',
      status: 'ringing',
      startedAt: Date.now(),
    })
    if (ringTimer.value) clearTimeout(ringTimer.value)
    ringTimer.value = setTimeout(async () => {
      if (calls.current?.id === String(res.id) && calls.current.status === 'ringing') {
        await callsApi.cancel(String(res.id)).catch(() => {})
        calls.clear()
        ui.notify('info', 'No answer — missed call recorded.')
        void load()
      }
    }, 45000)
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not start the call.')
  }
}

watch(
  () => route.params.callId,
  (callId) => {
    if (callId) tab.value = 'recent'
    if (route.query.tab === 'missed') tab.value = 'missed'
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (ringTimer.value) clearTimeout(ringTimer.value)
})

void load()
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Contacts & Calls" subtitle="Peer-to-peer voice and video inside the app." />
    <UiTabs
      :model-value="tab"
      :tabs="[
        { id: 'contacts', label: `Contacts (${contacts.length})` },
        { id: 'recent', label: 'Recent' },
        { id: 'missed', label: `Missed (${missed.length})` },
      ]"
      @update:model-value="tab = $event"
    />
    <p v-if="loading" class="py-8 text-center text-sm text-slate-400">Loading…</p>
    <template v-else>
      <UiCard v-if="tab === 'contacts'">
        <div class="mb-3">
          <UiInput :model-value="search" placeholder="Search contacts…" @update:model-value="search = $event" />
        </div>
        <UiEmpty v-if="!filteredContacts.length" title="No contacts" hint="Your teachers, learners, and friends appear here." />
        <ul v-else class="divide-y divide-slate-100">
          <li v-for="c in filteredContacts" :key="String(c.userId)" class="flex items-center gap-3 py-2.5">
            <span class="relative">
              <UiAvatar :name="String(c.name)" size="sm" />
              <span
                class="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white"
                :class="c.online ? 'bg-emerald-500' : 'bg-slate-300'"
                :title="c.online ? 'Online' : 'Offline'"
              />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium">{{ c.name }}</span>
              <span class="block truncate text-xs capitalize text-slate-400">
                {{ c.kind }} · {{ c.institutionName }}
                <template v-if="(c.subjectNames as string[])?.length"> · {{ (c.subjectNames as string[]).slice(0, 3).join(', ') }}</template>
              </span>
            </span>
            <UiBadge v-if="!c.online" tone="slate">offline</UiBadge>
            <UiButton variant="ghost" title="Voice call" @click="startCall(c, 'voice')">
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" /></svg>
            </UiButton>
            <UiButton variant="ghost" title="Video call" @click="startCall(c, 'video')">
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z" /></svg>
            </UiButton>
          </li>
        </ul>
      </UiCard>
      <UiCard v-if="tab === 'recent'">
        <UiEmpty v-if="!history.length" title="No calls yet" hint="Calls you make and receive appear here." />
        <ul v-else class="divide-y divide-slate-100">
          <li v-for="h in history" :key="String(h.id)" class="flex items-center gap-3 py-2.5">
            <UiAvatar :name="otherParty(h).name" size="sm" />
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium" :class="h.status === 'missed' ? 'text-red-600' : ''">
                {{ otherParty(h).name }}
              </span>
              <span class="block text-xs text-slate-400">
                {{ otherParty(h).outgoing ? 'Outgoing' : 'Incoming' }} · {{ h.kind }} · {{ h.status }} ·
                {{ String(h.createdAt).slice(0, 16).replace('T', ' ') }}
              </span>
            </span>
            <UiButton
              variant="ghost"
              @click="startCall({ userId: otherParty(h).outgoing ? h.calleeUserId : h.callerUserId, name: otherParty(h).name, institutionName: otherParty(h).institution }, String(h.kind) === 'video' ? 'video' : 'voice')"
            >
              Call back
            </UiButton>
          </li>
        </ul>
      </UiCard>
      <UiCard v-if="tab === 'missed'">
        <UiEmpty v-if="!missed.length" title="No missed calls" hint="Missed calls land here with a callback button." />
        <ul v-else class="divide-y divide-slate-100">
          <li v-for="h in missed" :key="String(h.id)" class="flex items-center gap-3 py-2.5">
            <UiAvatar :name="String(h.callerName)" size="sm" />
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium text-red-600">{{ h.callerName }}</span>
              <span class="block text-xs text-slate-400">
                Missed {{ h.kind }} call · {{ String(h.createdAt).slice(0, 16).replace('T', ' ') }}
              </span>
            </span>
            <UiButton
              variant="secondary"
              @click="startCall({ userId: h.callerUserId, name: h.callerName, institutionName: h.callerInstitutionName }, String(h.kind) === 'video' ? 'video' : 'voice')"
            >
              Call back
            </UiButton>
          </li>
        </ul>
      </UiCard>
    </template>
  </div>
</template>
