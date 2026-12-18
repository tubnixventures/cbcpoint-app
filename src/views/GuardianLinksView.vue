<script setup lang="ts">
import { reactive, ref } from 'vue'
import { peopleApi } from '@/api/modules/people'
import { parentCreateLearnerSchema } from '@/api/schemas'
import { validateKenyaLocation } from '@/data/kenyaAdmin'
import { useForm } from '@/composables/useForm'
import { useResource } from '@/composables/useResource'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import ConfirmModal from '@/components/domain/ConfirmModal.vue'
import KenyaLocationFields from '@/components/domain/KenyaLocationFields.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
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

const q = ref('')
const list = useResource(() => peopleApi.linkRequests(isParent ? 'outgoing' : 'incoming', q.value ? { q: q.value } : undefined))
const learners = useResource(
  () => (isParent ? peopleApi.myLearners(q.value ? { q: q.value } : undefined) : Promise.resolve([])),
)

const showNew = ref(false)
const showCreateLearner = ref(false)
const confirmId = ref<string | null>(null)
const deleteLinkId = ref<string | null>(null)
const otp = ref('')
const otpView = ref<string | null>(null)
const busy = ref(false)

const form = reactive({ studentId: '', birthCertificateNumber: '', admissionNumber: '', relationship: 'guardian' })

const resetModal = reactive({ open: false, learnerId: '', learnerName: '', newPassword: '' })
const editModal = reactive({
  open: false,
  learnerId: '',
  fullName: '',
  email: '',
  birthCertificateNumber: '',
  region: '',
  county: '',
  constituency: '',
  ward: '',
  village: '',
})
const editErrors = reactive<Record<string, string | undefined>>({})

const {
  values: createValues,
  errors: createErrors,
  submitting: creatingLearner,
  submit: submitCreateLearner,
  reset: resetCreateLearner,
} = useForm(parentCreateLearnerSchema, {
  fullName: '',
  birthCertificateNumber: '',
  dateOfBirth: '',
  gender: 'M',
  email: '',
  password: '',
  relationship: 'guardian',
  region: '',
  county: '',
  constituency: '',
  ward: '',
  village: '',
})

function searchAll() {
  void list.reload()
  if (isParent) void learners.reload()
}

function locationSummary(row: Record<string, unknown>): string {
  const loc = (row.location ?? {}) as Record<string, unknown>
  const parts = [
    row.village ?? loc.village,
    row.ward ?? loc.ward,
    row.constituency ?? loc.constituency,
    row.county ?? loc.county,
    row.region ?? loc.region,
  ]
    .map((x) => (x ? String(x) : ''))
    .filter(Boolean)
  return parts.length ? parts.join(', ') : '—'
}

async function createLearner() {
  await submitCreateLearner(async (data) => {
    const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== '' && v !== undefined))
    const res = await ui.runActivity(
      {
        eventName: 'Creating learner account',
        loadingTitle: 'Creating learner account…',
        loadingMessage: `Setting up ${data.fullName} with Birth Certificate ${data.birthCertificateNumber}.`,
        successTitle: 'Learner account created',
        successMessage: `${data.fullName} has been created and linked to your parent dashboard.`,
      },
      async () =>
        peopleApi.createLearner({
          ...clean,
          location: {
            region: data.region,
            county: data.county,
            constituency: data.constituency,
            ward: data.ward,
            village: data.village,
          },
        }),
    )
    if (res) {
      showCreateLearner.value = false
      resetCreateLearner({
        fullName: '',
        birthCertificateNumber: '',
        dateOfBirth: '',
        gender: 'M',
        email: '',
        password: '',
        relationship: 'guardian',
        region: '',
        county: '',
        constituency: '',
        ward: '',
        village: '',
      })
      void learners.reload()
      void auth.fetchMe()
    }
    return res
  }).catch(() => null)
}

function openResetPassword(row: Record<string, unknown>) {
  resetModal.learnerId = String(row.id ?? row.userId ?? '')
  resetModal.learnerName = String(row.fullName ?? 'Learner')
  resetModal.newPassword = ''
  resetModal.open = true
}

async function submitResetPassword() {
  if (resetModal.newPassword.length < 8) {
    ui.notify('error', 'New password needs at least 8 characters.')
    return
  }
  busy.value = true
  const res = await ui.runActivity(
    {
      eventName: 'Resetting learner password',
      loadingTitle: 'Resetting password…',
      loadingMessage: `Updating sign-in password for ${resetModal.learnerName}.`,
      successTitle: 'Learner password reset',
      successMessage: `${resetModal.learnerName} can now sign in with the new password.`,
    },
    async () => peopleApi.resetLearnerPassword(resetModal.learnerId, resetModal.newPassword),
  )
  busy.value = false
  if (res) resetModal.open = false
}

function openEditLearner(row: Record<string, unknown>) {
  for (const k of Object.keys(editErrors)) delete editErrors[k]
  const loc = (row.location ?? {}) as Record<string, unknown>
  editModal.learnerId = String(row.id ?? row.userId ?? '')
  editModal.fullName = String(row.fullName ?? '')
  editModal.email = String(row.email ?? '')
  editModal.birthCertificateNumber = String(row.birthCertificateNumber ?? '')
  editModal.region = String(row.region ?? loc.region ?? '')
  editModal.county = String(row.county ?? loc.county ?? '')
  editModal.constituency = String(row.constituency ?? loc.constituency ?? '')
  editModal.ward = String(row.ward ?? loc.ward ?? '')
  editModal.village = String(row.village ?? loc.village ?? '')
  editModal.open = true
}

async function saveEditLearner() {
  for (const k of Object.keys(editErrors)) delete editErrors[k]
  const errs = validateKenyaLocation(editModal, { requireAll: true, requireVillage: true })
  if (errs.length) {
    for (const e of errs) editErrors[e.field] = e.message
    ui.notify('error', errs[0]?.message ?? 'Check location fields')
    return
  }
  busy.value = true
  const res = await ui.runActivity(
    {
      eventName: 'Updating learner location',
      loadingTitle: 'Updating learner details…',
      loadingMessage: `Saving updated home location and profile for ${editModal.fullName}.`,
      successTitle: 'Learner record updated',
      successMessage: 'Details and home location saved.',
    },
    async () =>
      peopleApi.updateLearner(editModal.learnerId, {
        fullName: editModal.fullName,
        email: editModal.email || undefined,
        birthCertificateNumber: editModal.birthCertificateNumber || undefined,
        region: editModal.region,
        county: editModal.county,
        constituency: editModal.constituency,
        ward: editModal.ward,
        village: editModal.village,
        location: {
          region: editModal.region,
          county: editModal.county,
          constituency: editModal.constituency,
          ward: editModal.ward,
          village: editModal.village,
        },
      }),
  )
  busy.value = false
  if (res) {
    editModal.open = false
    void learners.reload()
  }
}

async function createLinkRequest() {
  if (!form.studentId && !form.birthCertificateNumber && !form.admissionNumber) {
    ui.notify('error', 'Enter the learner birth certificate number, student ID, or admission number.')
    return
  }
  busy.value = true
  const res = await ui.runActivity(
    {
      eventName: 'Linking learner',
      loadingTitle: 'Sending link request…',
      loadingMessage: 'Submitting parent-learner guardian link request.',
      successTitle: 'Link request sent',
      successMessage: 'The learner must approve this request and share the confirmation code.',
    },
    async () => peopleApi.linkRequest({ ...form }),
  )
  busy.value = false
  if (res) {
    showNew.value = false
    void list.reload()
  }
}

async function decide(id: string, decision: 'approve' | 'reject') {
  const res = await ui.runActivity(
    {
      eventName: decision === 'approve' ? 'Approving link request' : 'Rejecting link request',
      loadingTitle: 'Recording decision…',
      loadingMessage: 'Updating guardian link request.',
      successTitle: decision === 'approve' ? 'Link request approved' : 'Link request rejected',
      successMessage:
        decision === 'approve' ? 'Share the 6-digit confirmation code with your parent.' : 'The request was rejected.',
    },
    async () => peopleApi.linkApprove(id, decision),
  )
  if (res) void list.reload()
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
  const id = confirmId.value
  const res = await ui.runActivity(
    {
      eventName: 'Confirming guardian link',
      loadingTitle: 'Linking parent and learner…',
      loadingMessage: 'Verifying the 6-digit confirmation code.',
      successTitle: 'Parent account linked',
      successMessage: 'You can now manage this learner from your dashboard.',
    },
    async () => peopleApi.linkConfirm(id, otp.value),
  )
  busy.value = false
  if (res) {
    confirmId.value = null
    otp.value = ''
    void list.reload()
    void auth.fetchMe()
  }
}

async function confirmDeleteLink() {
  if (!deleteLinkId.value) return
  const id = deleteLinkId.value
  deleteLinkId.value = null
  const res = await ui.runActivity(
    {
      eventName: 'Deleting link request',
      loadingTitle: 'Cancelling link request…',
      loadingMessage: 'Removing the pending guardian link request.',
      successTitle: 'Link request deleted',
      successMessage: 'The link request has been removed.',
    },
    async () => peopleApi.linkCancel(id),
  )
  if (res) void list.reload()
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader
      :title="isParent ? 'My learners & guardian links' : 'Guardian links'"
      :subtitle="isParent
        ? 'Create your children, update their home village & ward, reset their passwords, or link existing learners.'
        : 'Parents attach with the learner ID or birth certificate; learners approve and share a code.'"
    >
      <template v-if="isParent" #actions>
        <div class="flex flex-wrap gap-2">
          <UiButton variant="secondary" @click="showNew = true">Link existing learner</UiButton>
          <UiButton variant="primary" @click="showCreateLearner = true">Create learner</UiButton>
        </div>
      </template>
    </PageHeader>

    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search learners or link requests…" @search="searchAll" @clear="searchAll" />
    </div>

    <UiCard v-if="isParent" title="My linked learners" subtitle="Reset passwords or keep home location & village updated for child safety.">
      <UiTable
        :columns="[
          { key: 'fullName', label: 'Learner' },
          { key: 'birthCertificateNumber', label: 'Birth Cert No' },
          { key: 'location', label: 'Location (Village → Region)' },
          { key: 'institutionName', label: 'School' },
        ]"
        :rows="learners.data.value ?? []"
        :loading="learners.loading.value"
        :error="learners.error.value"
        empty-text="No linked learners yet. Create a learner above or send a link request."
        @retry="learners.reload()"
      >
        <template #cell-location="{ row }">{{ locationSummary(row) }}</template>
        <template #actions="{ row }">
          <span class="flex justify-end gap-1">
            <UiButton variant="ghost" @click="openEditLearner(row)">Edit location</UiButton>
            <UiButton variant="secondary" @click="openResetPassword(row)">Reset password</UiButton>
          </span>
        </template>
      </UiTable>
    </UiCard>

    <UiCard :title="isParent ? 'Link requests' : 'Requests for me'">
      <UiTable
        :columns="[
          { key: isParent ? 'studentName' : 'parentName', label: isParent ? 'Learner' : 'Parent' },
          { key: 'relationship', label: 'As' },
          { key: 'status', label: 'Status' },
        ]"
        :rows="list.data.value ?? []"
        :loading="list.loading.value"
        :error="list.error.value"
        empty-text="No link requests yet."
        @retry="list.reload()"
      >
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
            <UiButton v-if="row.status === 'pending' || row.status === 'approved'" variant="ghost" @click="deleteLinkId = String(row.id)">Delete</UiButton>
          </span>
        </template>
      </UiTable>
      <p class="mt-3 text-xs text-slate-400">A learner can have at most 4 linked parents: father, mother, and 2 guardians.</p>
    </UiCard>

    <UiModal v-if="showCreateLearner" title="Create learner account" @close="showCreateLearner = false">
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Full name" :model-value="String(createValues.fullName ?? '')" :error="createErrors.fullName"
          required @update:model-value="createValues.fullName = $event" />
        <UiInput label="Birth certificate number" :model-value="String(createValues.birthCertificateNumber ?? '')"
          :error="createErrors.birthCertificateNumber" placeholder="e.g. BC12345678" required
          @update:model-value="createValues.birthCertificateNumber = $event" />
        <UiInput label="Date of birth" :model-value="String(createValues.dateOfBirth ?? '')" type="date"
          :error="createErrors.dateOfBirth" required @update:model-value="createValues.dateOfBirth = $event" />
        <UiSelect label="Gender" :model-value="String(createValues.gender ?? 'M')"
          :options="[{ value: 'M', label: 'Male' }, { value: 'F', label: 'Female' }, { value: 'Other', label: 'Other' }]"
          @update:model-value="createValues.gender = $event" />
        <UiInput label="Email (optional)" :model-value="String(createValues.email ?? '')" type="email"
          :error="createErrors.email" @update:model-value="createValues.email = $event" />
        <UiInput label="Initial password" :model-value="String(createValues.password ?? '')" type="password"
          :error="createErrors.password" required @update:model-value="createValues.password = $event" />
        <div class="sm:col-span-2">
          <UiSelect label="I am the learner's" :model-value="String(createValues.relationship ?? 'guardian')"
            :options="[{ value: 'father', label: 'Father' }, { value: 'mother', label: 'Mother' }, { value: 'guardian', label: 'Guardian' }]"
            @update:model-value="createValues.relationship = $event" />
        </div>
        <div class="sm:col-span-2 border-t border-slate-200 pt-3">
          <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Learner home location (Region → Ward & Village)
          </p>
          <KenyaLocationFields
            :region="String(createValues.region ?? '')"
            :county="String(createValues.county ?? '')"
            :constituency="String(createValues.constituency ?? '')"
            :ward="String(createValues.ward ?? '')"
            :village="String(createValues.village ?? '')"
            required
            village-required
            :errors="createErrors"
            @update:region="createValues.region = $event"
            @update:county="createValues.county = $event"
            @update:constituency="createValues.constituency = $event"
            @update:ward="createValues.ward = $event"
            @update:village="createValues.village = $event"
          />
        </div>
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showCreateLearner = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="creatingLearner" @click="createLearner">Create & link learner</UiButton>
      </template>
    </UiModal>

    <UiModal v-if="resetModal.open" :title="`Reset password · ${resetModal.learnerName}`" @close="resetModal.open = false">
      <div class="grid gap-3">
        <UiInput label="New password (min 8 characters)" :model-value="resetModal.newPassword" type="password" required
          @update:model-value="resetModal.newPassword = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="resetModal.open = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="busy" @click="submitResetPassword">Reset password</UiButton>
      </template>
    </UiModal>

    <UiModal v-if="editModal.open" title="Edit learner details & location" @close="editModal.open = false">
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Full name" :model-value="editModal.fullName" required @update:model-value="editModal.fullName = $event" />
        <UiInput label="Birth certificate number" :model-value="editModal.birthCertificateNumber"
          @update:model-value="editModal.birthCertificateNumber = $event" />
        <div class="sm:col-span-2">
          <UiInput label="Email (optional)" :model-value="editModal.email" type="email" @update:model-value="editModal.email = $event" />
        </div>
        <div class="sm:col-span-2">
          <KenyaLocationFields
            :region="editModal.region"
            :county="editModal.county"
            :constituency="editModal.constituency"
            :ward="editModal.ward"
            :village="editModal.village"
            required
            village-required
            :errors="editErrors"
            @update:region="editModal.region = $event"
            @update:county="editModal.county = $event"
            @update:constituency="editModal.constituency = $event"
            @update:ward="editModal.ward = $event"
            @update:village="editModal.village = $event"
          />
        </div>
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="editModal.open = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="busy" @click="saveEditLearner">Save changes</UiButton>
      </template>
    </UiModal>

    <UiModal v-if="showNew" title="Link existing learner" @close="showNew = false">
      <div class="grid gap-3">
        <UiInput label="Birth certificate number" :model-value="form.birthCertificateNumber" placeholder="BC12345678"
          @update:model-value="form.birthCertificateNumber = $event" />
        <UiInput label="Or learner student ID" :model-value="form.studentId" placeholder="std_…"
          @update:model-value="form.studentId = $event" />
        <UiInput label="Or admission number (same school)" :model-value="form.admissionNumber"
          @update:model-value="form.admissionNumber = $event" />
        <UiSelect label="I am the learner's" :model-value="form.relationship"
          :options="[{ value: 'father', label: 'Father' }, { value: 'mother', label: 'Mother' }, { value: 'guardian', label: 'Guardian' }]"
          @update:model-value="form.relationship = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showNew = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="busy" @click="createLinkRequest">Send request</UiButton>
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
      <p class="max-w-full break-all text-center font-mono text-3xl font-black tracking-widest">{{ otpView }}</p>
      <p class="mt-2 break-words text-center text-sm text-slate-500">Only share it with your real parent or guardian.</p>
    </UiModal>

    <ConfirmModal
      v-if="deleteLinkId"
      title="Delete guardian link request?"
      message="This pending guardian link request will be permanently removed."
      confirm-label="Delete"
      danger
      @close="deleteLinkId = null"
      @confirm="confirmDeleteLink"
    />
  </div>
</template>
