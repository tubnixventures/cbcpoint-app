<script setup lang="ts">
import { reactive, ref } from 'vue'
import { operationsApi } from '@/api/modules/operations'
import { academicsApi } from '@/api/modules/academics'
import { useResource, cell } from '@/composables/useResource'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import TransferSteps from '@/components/domain/TransferSteps.vue'
import ConfirmModal from '@/components/domain/ConfirmModal.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiErrorState from '@/components/ui/UiErrorState.vue'

const auth = useAuthStore()
const ui = useUiStore()
const isStaff = auth.portal === 'institution' || auth.portal === 'teacher'
const tab = ref('mine')
const q = ref('')

const mine = useResource(() => operationsApi.transfersMine(q.value ? { q: q.value } : undefined))
const all = useResource(() =>
  isStaff && auth.hasInstitution ? operationsApi.transfers(q.value ? { q: q.value } : undefined) : Promise.resolve([]),
)
const students = useResource(() => (auth.hasInstitution ? academicsApi.students() : Promise.resolve([])))
const busy = ref(false)

const showRequest = ref(false)
const req = reactive({ studentId: '', receivingInstitutionId: '', reason: '' })
const decision = reactive({ open: false, mode: 'release' as 'release' | 'accept', id: '', choice: 'yes', classId: '', yearId: '', note: '' })
const cancelId = ref<string | null>(null)

const STEPS = ['Requested', 'Released', 'Accepted', 'Checked in']
const STEP_OF: Record<string, number> = { pending_release: 0, pending_acceptance: 1, pending_checkin: 2, checked_in: 3 }

function stepOf(status: string): number {
  return STEP_OF[status] ?? -1
}
const TERMINAL = ['rejected', 'expired', 'cancelled']
const outgoing = () => ((all.data.value ?? {}) as { outgoing?: Record<string, unknown>[] }).outgoing ?? []
const incoming = () => ((all.data.value ?? {}) as { incoming?: Record<string, unknown>[] }).incoming ?? []

function reloadAll() {
  void mine.reload()
  if (isStaff && auth.hasInstitution) void all.reload()
}

async function requestTransfer() {
  if (!req.studentId || !req.receivingInstitutionId || req.reason.trim().length < 4) {
    ui.notify('error', 'Pick a learner, the new school ID, and a reason.')
    return
  }
  busy.value = true
  const res = await ui.runActivity(
    {
      eventName: 'Transferring learner',
      loadingTitle: 'Submitting transfer request…',
      loadingMessage: 'Sending learner transfer request to the current and receiving schools.',
      successTitle: 'Transfer requested',
      successMessage: 'Your current school must release the learner before the receiving school accepts.',
    },
    async () => operationsApi.transferRequest({ ...req }),
  )
  busy.value = false
  if (res) {
    showRequest.value = false
    reloadAll()
  }
}

async function decide() {
  busy.value = true
  const eventName = decision.mode === 'release' ? 'Releasing learner transfer' : 'Accepting learner transfer'
  const res = await ui.runActivity(
    {
      eventName,
      loadingTitle: `${eventName}…`,
      loadingMessage: 'Recording school transfer decision.',
      successTitle: 'Decision recorded',
      successMessage: 'The transfer workflow has been updated.',
    },
    async () => {
      if (decision.mode === 'release') {
        return operationsApi.releaseDecision(decision.id, {
          decision: decision.choice === 'yes' ? 'release' : 'reject',
          note: decision.note || undefined,
        })
      }
      return operationsApi.acceptDecision(decision.id, {
        decision: decision.choice === 'yes' ? 'accept' : 'reject',
        targetClassId: decision.classId || undefined,
        targetAcademicYearId: decision.yearId || undefined,
        note: decision.note || undefined,
      })
    },
  )
  busy.value = false
  if (res) {
    decision.open = false
    reloadAll()
  }
}

async function checkin(id: string) {
  const res = await ui.runActivity(
    {
      eventName: 'Completing learner transfer',
      loadingTitle: 'Checking in learner…',
      loadingMessage: 'Activating enrollment at the receiving school.',
      successTitle: 'Checked in successfully',
      successMessage: 'Welcome to the new school.',
    },
    async () => operationsApi.checkin(id),
  )
  if (res) {
    reloadAll()
    void auth.fetchMe()
  }
}

async function cancel() {
  if (!cancelId.value) return
  const targetId = cancelId.value
  cancelId.value = null
  const res = await ui.runActivity(
    {
      eventName: 'Cancelling transfer',
      loadingTitle: 'Cancelling transfer…',
      loadingMessage: 'Stopping the active learner transfer request.',
      successTitle: 'Transfer cancelled',
      successMessage: 'The transfer request has been removed.',
    },
    async () => operationsApi.cancelTransfer(targetId),
  )
  if (res) reloadAll()
}

function openDecision(mode: 'release' | 'accept', id: string) {
  decision.mode = mode
  decision.id = id
  decision.choice = 'yes'
  decision.classId = ''
  decision.yearId = ''
  decision.note = ''
  decision.open = true
}

const activeError = () => (tab.value === 'mine' ? mine.error.value : all.error.value)
const activeRows = () => (tab.value === 'mine' ? (mine.data.value ?? []) : tab.value === 'outgoing' ? outgoing() : incoming())
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Transfers" subtitle="Learners and parents initiate; both schools accept; then check in.">
      <template v-if="!isStaff" #actions>
        <UiButton variant="primary" @click="showRequest = true">Request transfer</UiButton>
      </template>
    </PageHeader>
    <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <UiTabs v-model="tab" :tabs="isStaff
        ? [{ id: 'mine', label: 'My transfers' }, { id: 'outgoing', label: 'Release' }, { id: 'incoming', label: 'Accept' }]
        : [{ id: 'mine', label: 'My transfers' }]" />
      <div class="w-full min-w-0 sm:max-w-sm">
        <SearchBar v-model="q" placeholder="Search transfers…" @search="reloadAll" @clear="reloadAll" />
      </div>
    </div>
    <UiErrorState v-if="activeError()" :message="activeError()!" @retry="reloadAll" />
    <div v-else class="space-y-4">
      <UiCard v-for="t in activeRows()" :key="String(t.id)"
        :title="String(t.studentName)" :subtitle="`Reason: ${cell(t, 'reason')}`">
        <TransferSteps v-if="stepOf(String(t.status)) >= 0" :steps="STEPS" :current="stepOf(String(t.status))" />
        <UiBadge v-else :tone="String(t.status) === 'accepted' ? 'green' : 'red'">{{ cell(t, 'status') }}</UiBadge>
        <div class="mt-3 flex flex-wrap gap-2">
          <UiButton v-if="tab === 'outgoing' && t.status === 'pending_release'" variant="secondary" @click="openDecision('release', String(t.id))">Release decision</UiButton>
          <UiButton v-if="tab === 'incoming' && t.status === 'pending_acceptance'" variant="secondary" @click="openDecision('accept', String(t.id))">Accept decision</UiButton>
          <UiButton v-if="t.status === 'pending_checkin'" variant="primary" @click="checkin(String(t.id))">Check in</UiButton>
          <UiButton v-if="!TERMINAL.includes(String(t.status)) && String(t.status) !== 'checked_in'" variant="ghost" @click="cancelId = String(t.id)">Cancel</UiButton>
        </div>
      </UiCard>
      <p v-if="!activeRows().length" class="text-sm text-slate-400">No transfers here yet.</p>
    </div>
    <UiModal v-if="showRequest" title="Request transfer" @close="showRequest = false">
      <div class="grid gap-3">
        <UiSelect label="Learner" :model-value="req.studentId"
          :options="(students.data.value ?? []).map((s) => ({ value: String(s.id), label: `${String(s.fullName)} · ${String(s.birthCertificateNumber ?? s.admissionNumber ?? '')}` }))"
          @update:model-value="req.studentId = $event" />
        <UiInput label="New school ID" :model-value="req.receivingInstitutionId" placeholder="inst_…" required
          @update:model-value="req.receivingInstitutionId = $event" />
        <UiTextarea label="Reason" :model-value="req.reason" required @update:model-value="req.reason = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showRequest = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="busy" @click="requestTransfer">Send request</UiButton>
      </template>
    </UiModal>
    <UiModal v-if="decision.open" :title="decision.mode === 'release' ? 'Release decision' : 'Accept decision'" @close="decision.open = false">
      <div class="grid gap-3">
        <UiSelect :label="decision.mode === 'release' ? 'Release the learner?' : 'Accept the learner?'"
          :model-value="decision.choice" :options="[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]"
          @update:model-value="decision.choice = $event" />
        <template v-if="decision.mode === 'accept' && decision.choice === 'yes'">
          <UiInput label="Target class ID" :model-value="decision.classId" required @update:model-value="decision.classId = $event" />
          <UiInput label="Target academic year ID" :model-value="decision.yearId" required @update:model-value="decision.yearId = $event" />
        </template>
        <UiTextarea label="Note (optional)" :model-value="decision.note" @update:model-value="decision.note = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="decision.open = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="busy" @click="decide">Record decision</UiButton>
      </template>
    </UiModal>
    <ConfirmModal v-if="cancelId" title="Delete / cancel transfer?" message="This stops the transfer request immediately. You can start a new one later."
      confirm-label="Delete transfer" danger @close="cancelId = null" @confirm="cancel" />
  </div>
</template>
