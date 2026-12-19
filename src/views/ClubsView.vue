<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { connectApi } from '@/api/modules/connect'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiAvatar from '@/components/ui/UiAvatar.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiEmpty from '@/components/ui/UiEmpty.vue'

const router = useRouter()
const auth = useAuthStore()
const ui = useUiStore()

const clubs = ref<Array<Record<string, unknown>>>([])
const loading = ref(false)
const selectedId = ref<string | null>(null)
const members = ref<Array<Record<string, unknown>>>([])
const conferences = ref<Array<Record<string, unknown>>>([])
const showCreate = ref(false)
const showConference = ref(false)
const form = ref({ name: '', category: 'academic', description: '', meetingSchedule: '', membershipMode: 'open' })
const confForm = ref({ title: '', kind: 'chat', agenda: '', startsAt: '' })

const canManage = computed(() => auth.can('cocurricular.manage') || auth.can('*'))
const selected = computed(() => clubs.value.find((c) => String(c.id) === selectedId.value) ?? null)
const pendingMembers = computed(() => members.value.filter((m) => String(m.status) === 'pending'))

async function load() {
  loading.value = true
  try {
    clubs.value = await connectApi.clubs()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not load clubs.')
  } finally {
    loading.value = false
  }
}

async function select(id: string) {
  selectedId.value = id
  try {
    const [m, c] = await Promise.all([connectApi.clubMembers(id), connectApi.clubConferences(id)])
    members.value = m
    conferences.value = c
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not load club details.')
  }
}

async function create() {
  if (!form.value.name.trim() || !form.value.meetingSchedule.trim()) {
    ui.notify('error', 'Name and meeting schedule are required.')
    return
  }
  try {
    const club = await connectApi.createClub({ ...form.value })
    ui.notify('success', 'Club created with its own group chat.')
    showCreate.value = false
    form.value = { name: '', category: 'academic', description: '', meetingSchedule: '', membershipMode: 'open' }
    await load()
    await select(String(club.id))
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not create club.')
  }
}

async function join() {
  if (!selectedId.value) return
  try {
    const res = await connectApi.clubJoin(selectedId.value)
    ui.notify('success', String(res.status) === 'active' ? 'Welcome to the club!' : 'Join request sent for approval.')
    await select(selectedId.value)
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not join.')
  }
}

async function leave() {
  if (!selectedId.value) return
  try {
    await connectApi.clubLeave(selectedId.value)
    ui.notify('info', 'You left the club.')
    await select(selectedId.value)
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not leave.')
  }
}

async function approve(membershipId: string) {
  if (!selectedId.value) return
  try {
    await connectApi.clubApprove(selectedId.value, membershipId)
    await select(selectedId.value)
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not approve.')
  }
}

async function reject(membershipId: string) {
  if (!selectedId.value) return
  try {
    await connectApi.clubReject(selectedId.value, membershipId)
    await select(selectedId.value)
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not reject.')
  }
}

async function schedule() {
  if (!selectedId.value || !confForm.value.title.trim() || !confForm.value.startsAt) {
    ui.notify('error', 'Title and start time are required.')
    return
  }
  try {
    const conf = await connectApi.scheduleConference(selectedId.value, { ...confForm.value })
    ui.notify('success', 'Conference scheduled.')
    showConference.value = false
    confForm.value = { title: '', kind: 'chat', agenda: '', startsAt: '' }
    await select(selectedId.value)
    if (conf.liveDebateRoomId) void router.push(`/debates/${conf.liveDebateRoomId}`)
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not schedule.')
  }
}

function openChat() {
  void router.push('/communications')
}

void load()
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Clubs & Societies" subtitle="Groups with chats and conferences — even during holidays.">
      <template v-if="canManage" #actions>
        <UiButton variant="primary" @click="showCreate = true">New club</UiButton>
      </template>
    </PageHeader>
    <div class="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
      <UiCard title="All clubs">
        <p v-if="loading" class="py-6 text-center text-sm text-slate-400">Loading…</p>
        <UiEmpty v-else-if="!clubs.length" title="No clubs yet" hint="Staff can create the first club." />
        <ul v-else class="space-y-1">
          <li v-for="c in clubs" :key="String(c.id)">
            <button
              type="button"
              class="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-slate-50"
              :class="String(c.id) === selectedId ? 'bg-brand-50' : ''"
              @click="select(String(c.id))"
            >
              <UiAvatar :name="String(c.name)" size="sm" />
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-medium">{{ c.name }}</span>
                <span class="block text-xs capitalize text-slate-400">{{ c.category }} · {{ c.membershipMode === 'approval' ? 'approval' : 'open' }}</span>
              </span>
            </button>
          </li>
        </ul>
      </UiCard>
      <div class="space-y-4">
        <UiEmpty v-if="!selected" title="Pick a club" hint="Choose a club to see members and conferences." />
        <template v-else>
          <UiCard :title="String(selected.name)" :subtitle="String(selected.description ?? selected.meetingSchedule ?? '')">
            <template #actions>
              <UiButton variant="secondary" @click="openChat">Open chat</UiButton>
              <UiButton variant="ghost" @click="leave">Leave</UiButton>
              <UiButton variant="primary" @click="join">Join</UiButton>
            </template>
            <p class="text-sm text-slate-600">Meets: {{ selected.meetingSchedule }}</p>
          </UiCard>
          <UiCard v-if="canManage && pendingMembers.length" title="Pending approvals">
            <ul class="divide-y divide-slate-100">
              <li v-for="m in pendingMembers" :key="String(m.id)" class="flex items-center gap-3 py-2">
                <span class="min-w-0 flex-1 truncate text-sm">{{ m.studentName }}</span>
                <UiButton variant="primary" @click="approve(String(m.id))">Approve</UiButton>
                <UiButton variant="ghost" @click="reject(String(m.id))">Reject</UiButton>
              </li>
            </ul>
          </UiCard>
          <UiCard title="Conferences">
            <template v-if="canManage" #actions>
              <UiButton variant="secondary" @click="showConference = true">Schedule</UiButton>
            </template>
            <UiEmpty v-if="!conferences.length" title="No conferences" hint="Schedule a chat hangout, call, or debate." />
            <ul v-else class="divide-y divide-slate-100">
              <li v-for="cf in conferences" :key="String(cf.id)" class="flex flex-wrap items-center gap-2 py-2.5">
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-sm font-medium">{{ cf.title }}</span>
                  <span class="block text-xs text-slate-400">{{ String(cf.startsAt).slice(0, 16).replace('T', ' ') }}</span>
                </span>
                <UiBadge :tone="cf.status === 'live' ? 'green' : 'slate'">{{ cf.status }}</UiBadge>
                <UiBadge tone="blue">{{ cf.kind }}</UiBadge>
                <UiButton
                  v-if="cf.kind === 'debate' && cf.liveDebateRoomId"
                  variant="secondary"
                  @click="router.push(`/debates/${cf.liveDebateRoomId}`)"
                >
                  Open debate
                </UiButton>
              </li>
            </ul>
          </UiCard>
          <UiCard :title="`Members (${members.filter((m) => m.status === 'active').length})`">
            <ul class="divide-y divide-slate-100">
              <li v-for="m in members.filter((x) => x.status === 'active')" :key="String(m.id)" class="flex items-center gap-3 py-2">
                <UiAvatar :name="String(m.studentName)" size="sm" />
                <span class="min-w-0 flex-1 truncate text-sm">{{ m.studentName }}</span>
                <UiBadge tone="slate">{{ m.role }}</UiBadge>
              </li>
            </ul>
          </UiCard>
        </template>
      </div>
    </div>

    <UiModal v-if="showCreate" title="New club" @close="showCreate = false">
      <div class="grid gap-3">
        <UiInput label="Name" :model-value="form.name" @update:model-value="form.name = $event" />
        <UiSelect
          label="Category" :model-value="form.category"
          :options="['academic', 'sports', 'arts', 'service', 'stem', 'faith'].map((c) => ({ value: c, label: c }))"
          @update:model-value="form.category = $event"
        />
        <UiInput label="Description" :model-value="form.description" @update:model-value="form.description = $event" />
        <UiInput label="Meeting schedule" :model-value="form.meetingSchedule" placeholder="Fridays 4pm"
          @update:model-value="form.meetingSchedule = $event" />
        <UiSelect
          label="Joining" :model-value="form.membershipMode"
          :options="[{ value: 'open', label: 'Open — join instantly' }, { value: 'approval', label: 'Approval — patron approves' }]"
          @update:model-value="form.membershipMode = $event"
        />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showCreate = false">Cancel</UiButton>
        <UiButton variant="primary" @click="create">Create</UiButton>
      </template>
    </UiModal>

    <UiModal v-if="showConference" title="Schedule conference" @close="showConference = false">
      <div class="grid gap-3">
        <UiInput label="Title" :model-value="confForm.title" @update:model-value="confForm.title = $event" />
        <UiSelect
          label="Kind" :model-value="confForm.kind"
          :options="[{ value: 'chat', label: 'Chat hangout' }, { value: 'call', label: 'Group call' }, { value: 'debate', label: 'Live debate' }]"
          @update:model-value="confForm.kind = $event"
        />
        <UiInput label="Agenda / motion" :model-value="confForm.agenda" @update:model-value="confForm.agenda = $event" />
        <UiInput label="Starts at" type="datetime-local" :model-value="confForm.startsAt" @update:model-value="confForm.startsAt = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showConference = false">Cancel</UiButton>
        <UiButton variant="primary" @click="schedule">Schedule</UiButton>
      </template>
    </UiModal>
  </div>
</template>
