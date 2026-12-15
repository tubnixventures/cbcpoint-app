<script setup lang="ts">
import { reactive, ref } from 'vue'
import { peopleApi } from '@/api/modules/people'
import { useResource } from '@/composables/useResource'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiModal from '@/components/ui/UiModal.vue'

const auth = useAuthStore()
const ui = useUiStore()
const isParent = auth.portal === 'parent'
const list = useResource(() => peopleApi.linkRequests(isParent ? 'outgoing' : 'incoming'))
const showNew = ref(false)
const confirmId = ref<string | null>(null)
const otp = ref('')
const otpView = ref<string | null>(null)
const busy = ref(false)
const form = reactive({ studentId: '', admissionNumber: '', relationship: 'guardian' })

async function create() {
  if (!form.studentId && !form.admissionNumber) {
    ui.notify('error', 'Enter the learner student ID or admission number.')
    return
  }
  busy.value = true
  try {
    await peopleApi.linkRequest({ ...form })
    ui.notify('success', 'Link request sent. The learner must approve it.')
    showNew.value = false
    void list.reload()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    busy.value = false
  }
}

async function decide(id: string, decision: 'approve' | 'reject') {
  try {
    await peopleApi.linkApprove(id, decision)
    ui.notify('success', decision === 'approve' ? 'Approved. Share your code with your parent.' : 'Request rejected')
    void list.reload()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  }
}

async function reveal(id: string) {
  try {
    const detail = await peopleApi.linkRequestDetail(id)
    otpView.value = String(detail.otp ?? '')
  } catch (err) {
    ui.notify('error', (err as Error).message)
  }
}

async function confirm() {
  if (!confirmId.value || otp.value.length !== 6) {
    ui.notify('error', 'Enter the 6-digit code from the learner.')
    return
  }
  busy.value = true
  try {
    await peopleApi.linkConfirm(confirmId.value, otp.value)
    ui.notify('success', 'Parent account linked')
    confirmId.value = null
    otp.value = ''
    void list.reload()
    void auth.fetchMe()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    busy.value = false
  }
}

async function cancel(id: string) {
  try {
    await peopleApi.linkCancel(id)
    ui.notify('success', 'Request cancelled')
    void list.reload()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  }
}
</script>

<template>
  <div>
    <PageHeader title="Guardian links" subtitle="Parents attach with the learner ID; learners approve and share a code." >
      <template v-if="isParent" #actions>
        <UiButton variant="primary" @click="showNew = true">Link a learner</UiButton>
      </template>
    </PageHeader>
    <UiCard :title="isParent ? 'My requests' : 'Requests for me'">
      <UiTable :columns="[
          { key: isParent ? 'studentName' : 'parentName', label: isParent ? 'Learner' : 'Parent' },
          { key: 'relationship', label: 'As' },
          { key: 'status', label: 'Status' },
        ]"
        :rows="list.data.value ?? []" :loading="list.loading.value" empty-text="No link requests yet.">
        <template #cell-status="{ value }">
          <UiBadge :tone="value === 'linked' ? 'green' : value === 'approved' ? 'blue' : value === 'pending' ? 'amber' : 'slate'">{{ value }}</UiBadge>
        </template>
        <template #actions="{ row }">
          <span class="flex justify-end gap-1">
            <template v-if="!isParent && row.status === 'pending'">
              <UiButton variant="ghost" @click="decide(String(row.id), 'approve')">Approve</UiButton>
              <UiButton variant="ghost" @click="decide(String(row.id), 'reject')">Reject</UiButton>
            </template>
            <UiButton v-if="!isParent && row.status === 'approved'" variant="ghost" @click="reveal(String(row.id))">Show code</UiButton>
            <UiButton v-if="isParent && row.status === 'approved'" variant="ghost" @click="confirmId = String(row.id)">Enter code</UiButton>
            <UiButton v-if="row.status === 'pending' || row.status === 'approved'" variant="ghost" @click="cancel(String(row.id))">Cancel</UiButton>
          </span>
        </template>
      </UiTable>
      <p class="mt-3 text-xs text-slate-400">A learner can have at most 4 linked parents: father, mother, and 2 guardians.</p>
    </UiCard>
    <UiModal v-if="showNew" title="Link a learner" @close="showNew = false">
      <div class="grid gap-3">
        <UiInput label="Learner student ID" :model-value="form.studentId" placeholder="std_…" @update:model-value="form.studentId = $event" />
        <UiInput label="Or admission number (same school)" :model-value="form.admissionNumber" @update:model-value="form.admissionNumber = $event" />
        <UiSelect label="I am the learner's" :model-value="form.relationship"
          :options="[{ value: 'father', label: 'Father' }, { value: 'mother', label: 'Mother' }, { value: 'guardian', label: 'Guardian' }]"
          @update:model-value="form.relationship = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showNew = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="busy" @click="create">Send request</UiButton>
      </template>
    </UiModal>
    <UiModal v-if="confirmId" title="Enter learner code" @close="confirmId = null">
      <UiInput label="6-digit code" :model-value="otp" inputmode="numeric" maxlength="6" placeholder="123456"
        @update:model-value="otp = $event" />
      <template #footer>
        <UiButton variant="ghost" @click="confirmId = null">Cancel</UiButton>
        <UiButton variant="primary" :loading="busy" @click="confirm">Confirm link</UiButton>
      </template>
    </UiModal>
    <UiModal v-if="otpView" title="Share this code" @close="otpView = null">
      <p class="text-center text-3xl font-black tracking-widest">{{ otpView }}</p>
      <p class="mt-2 text-center text-sm text-slate-500">Only share it with your real parent or guardian.</p>
    </UiModal>
  </div>
</template>
