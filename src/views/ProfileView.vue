<script setup lang="ts">
import { reactive, ref, watchEffect } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { authApi } from '@/api/modules/auth'
import { useResource, cell } from '@/composables/useResource'
import { validateKenyaLocation } from '@/data/kenyaAdmin'
import PageHeader from '@/components/domain/PageHeader.vue'
import AvatarUploader from '@/components/domain/AvatarUploader.vue'
import ConfirmModal from '@/components/domain/ConfirmModal.vue'
import KenyaLocationFields from '@/components/domain/KenyaLocationFields.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiAlert from '@/components/ui/UiAlert.vue'

const auth = useAuthStore()
const ui = useUiStore()
const isStudent = auth.portal === 'student'

const profileForm = reactive({
  fullName: '',
  phone: '',
  email: '',
  birthCertificateNumber: '',
  region: '',
  county: '',
  constituency: '',
  ward: '',
  village: '',
})
const locErrors = reactive<Record<string, string | undefined>>({})

watchEffect(() => {
  const p = auth.profile ?? {}
  const loc = (p.location ?? {}) as Record<string, unknown>
  if (!profileForm.fullName && p.fullName) profileForm.fullName = String(p.fullName)
  if (!profileForm.phone && p.phone) profileForm.phone = String(p.phone)
  if (!profileForm.email && p.email) profileForm.email = String(p.email)
  if (!profileForm.birthCertificateNumber && p.birthCertificateNumber) {
    profileForm.birthCertificateNumber = String(p.birthCertificateNumber)
  }
  if (!profileForm.region && (p.region || loc.region)) profileForm.region = String(p.region ?? loc.region ?? '')
  if (!profileForm.county && (p.county || loc.county)) profileForm.county = String(p.county ?? loc.county ?? '')
  if (!profileForm.constituency && (p.constituency || loc.constituency)) {
    profileForm.constituency = String(p.constituency ?? loc.constituency ?? '')
  }
  if (!profileForm.ward && (p.ward || loc.ward)) profileForm.ward = String(p.ward ?? loc.ward ?? '')
  if (!profileForm.village && (p.village || loc.village)) profileForm.village = String(p.village ?? loc.village ?? '')
})

const pw = reactive({ currentPassword: '', newPassword: '' })
const saving = ref(false)
const pwMsg = ref<string | null>(null)
const revokeId = ref<string | null>(null)
const sessions = useResource(() => authApi.sessions())
const schools = useResource(() => authApi.institutionHistory())

async function saveProfile() {
  for (const k of Object.keys(locErrors)) delete locErrors[k]
  const hasAnyLoc = Boolean(
    profileForm.region || profileForm.county || profileForm.constituency || profileForm.ward || profileForm.village,
  )
  if (isStudent || hasAnyLoc) {
    const errs = validateKenyaLocation(profileForm, {
      requireAll: isStudent || hasAnyLoc,
      requireVillage: isStudent,
    })
    if (errs.length) {
      for (const e of errs) locErrors[e.field] = e.message
      ui.notify('error', errs[0]?.message ?? 'Check location fields')
      return
    }
  }
  saving.value = true
  const payload: Record<string, unknown> = {
    fullName: profileForm.fullName,
    ...(profileForm.email ? { email: profileForm.email } : {}),
    ...(!isStudent && profileForm.phone ? { phone: profileForm.phone } : {}),
    ...(profileForm.birthCertificateNumber ? { birthCertificateNumber: profileForm.birthCertificateNumber } : {}),
    ...(profileForm.region ? { region: profileForm.region } : {}),
    ...(profileForm.county ? { county: profileForm.county } : {}),
    ...(profileForm.constituency ? { constituency: profileForm.constituency } : {}),
    ...(profileForm.ward ? { ward: profileForm.ward } : {}),
    ...(profileForm.village ? { village: profileForm.village } : {}),
  }
  if (profileForm.region && profileForm.county && profileForm.constituency && profileForm.ward) {
    payload.location = {
      region: profileForm.region,
      county: profileForm.county,
      constituency: profileForm.constituency,
      ward: profileForm.ward,
      village: profileForm.village,
    }
  }
  await ui.runActivity(
    {
      eventName: 'Updating profile & location',
      loadingTitle: 'Updating profile…',
      loadingMessage: 'Saving your profile details and Kenya administrative location.',
      successTitle: 'Profile updated',
      successMessage: 'Your profile and location details have been saved.',
    },
    async () => {
      await authApi.updateProfile(payload)
      await auth.fetchProfile()
      return true
    },
  )
  saving.value = false
}

async function changePassword() {
  pwMsg.value = null
  const res = await ui.runActivity(
    {
      eventName: 'Updating password',
      loadingTitle: 'Updating password…',
      loadingMessage: 'Checking current password and applying new credentials.',
      successTitle: 'Password updated',
      successMessage: 'Your password has been changed.',
    },
    async () => authApi.changePassword({ ...pw }),
  )
  if (res) {
    pwMsg.value = 'Password changed.'
    pw.currentPassword = ''
    pw.newPassword = ''
  }
}

async function revokeConfirmed() {
  if (!revokeId.value) return
  const id = revokeId.value
  revokeId.value = null
  const res = await ui.runActivity(
    {
      eventName: 'Deleting device session',
      loadingTitle: 'Revoking device session…',
      loadingMessage: 'Signing out the selected device.',
      successTitle: 'Session revoked',
      successMessage: 'The device session has been removed.',
    },
    async () => authApi.revokeSession(id),
  )
  if (res) void sessions.reload()
}
</script>

<template>
  <div>
    <PageHeader title="My profile" subtitle="Your photo, contact & home location details, security, and signed-in devices." />
    <div class="grid gap-4 lg:grid-cols-2">
      <UiCard title="Profile photo & details">
        <AvatarUploader />
        <div class="mt-4 grid gap-3">
          <UiInput label="Full name" :model-value="profileForm.fullName" @update:model-value="profileForm.fullName = $event" />
          <UiInput
            v-if="isStudent"
            label="Birth certificate number"
            :model-value="profileForm.birthCertificateNumber"
            @update:model-value="profileForm.birthCertificateNumber = $event"
          />
          <UiInput
            label="Email (optional for learners)"
            type="email"
            :model-value="profileForm.email"
            @update:model-value="profileForm.email = $event"
          />
          <UiInput v-if="!isStudent" label="Phone" :model-value="profileForm.phone" @update:model-value="profileForm.phone = $event" />
          <div class="border-t border-slate-200 pt-3">
            <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Home Location (Region → County → Constituency → Ward & Village)
            </p>
            <KenyaLocationFields
              :region="profileForm.region"
              :county="profileForm.county"
              :constituency="profileForm.constituency"
              :ward="profileForm.ward"
              :village="profileForm.village"
              :required="isStudent"
              :village-required="isStudent"
              :errors="locErrors"
              @update:region="profileForm.region = $event"
              @update:county="profileForm.county = $event"
              @update:constituency="profileForm.constituency = $event"
              @update:ward="profileForm.ward = $event"
              @update:village="profileForm.village = $event"
            />
          </div>
          <div><UiButton variant="primary" :loading="saving" @click="saveProfile">Save changes</UiButton></div>
        </div>
      </UiCard>
      <div class="min-w-0 space-y-4">
        <UiCard title="Change password">
          <UiAlert v-if="pwMsg" :tone="pwMsg === 'Password changed.' ? 'success' : 'error'" class="mb-3">{{ pwMsg }}</UiAlert>
          <div class="grid gap-3">
            <UiInput label="Current password" :model-value="pw.currentPassword" type="password"
              @update:model-value="pw.currentPassword = $event" />
            <UiInput label="New password" :model-value="pw.newPassword" type="password"
              @update:model-value="pw.newPassword = $event" />
            <div><UiButton variant="secondary" @click="changePassword">Update password</UiButton></div>
          </div>
        </UiCard>
        <UiCard title="My schools" subtitle="Current enrolments plus every school you remain an alumnus of.">
          <div v-if="schools.loading.value" class="py-4 text-center text-sm text-slate-400">Loading schools…</div>
          <div v-else-if="schools.error.value" class="py-2">
            <UiAlert tone="error">{{ schools.error.value }}</UiAlert>
          </div>
          <div v-else class="space-y-4">
            <div>
              <p class="text-xs font-bold uppercase tracking-widest text-slate-400">Current</p>
              <ul v-if="(schools.data.value?.current ?? []).length" class="mt-2 space-y-2">
                <li v-for="s in schools.data.value?.current ?? []" :key="String(s.membershipId)"
                  class="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
                  <strong>{{ String(s.institutionName) }}</strong>
                  <span class="text-slate-500"> · {{ String(s.accountType) }}</span>
                  <span v-if="s.className" class="block text-xs text-slate-500">
                    {{ String(s.className) }}<span v-if="s.level"> · {{ String(s.level) }}</span>
                  </span>
                </li>
              </ul>
              <p v-else class="mt-2 text-sm text-slate-400">No active school link.</p>
            </div>
            <div>
              <p class="text-xs font-bold uppercase tracking-widest text-slate-400">Previous schools (alumni)</p>
              <ul v-if="(schools.data.value?.previous ?? []).length" class="mt-2 space-y-2">
                <li v-for="s in schools.data.value?.previous ?? []" :key="String(s.institutionId)"
                  class="rounded-xl border border-slate-200 p-3 text-sm">
                  <strong>{{ String(s.institutionName) }}</strong>
                  <span class="text-slate-500"> · {{ String(s.reason) }} {{ String(s.exitedAt ?? '').slice(0, 10) }}</span>
                  <span v-if="s.className" class="block text-xs text-slate-500">
                    Last sat in {{ String(s.className) }}<span v-if="s.level"> · {{ String(s.level) }}</span>
                  </span>
                </li>
              </ul>
              <p v-else class="mt-2 text-sm text-slate-400">No previous schools yet.</p>
            </div>
          </div>
        </UiCard>
        <UiCard title="Signed-in devices" subtitle="Revoke any session you do not recognise.">
          <UiTable
            :columns="[{ key: 'deviceLabel', label: 'Device' }, { key: 'lastActiveAt', label: 'Last active' }]"
            :rows="sessions.data.value ?? []"
            :loading="sessions.loading.value"
            :error="sessions.error.value"
            @retry="sessions.reload()"
          >
            <template #cell-lastActiveAt="{ row }">{{ cell(row, 'lastActiveAt').slice(0, 16).replace('T', ' ') }}</template>
            <template #actions="{ row }">
              <UiButton variant="ghost" @click="revokeId = String(row.id)">Revoke</UiButton>
            </template>
          </UiTable>
        </UiCard>
      </div>
    </div>
    <ConfirmModal
      v-if="revokeId"
      title="Revoke device session?"
      message="That device will be signed out immediately and will need to sign in again."
      confirm-label="Delete session"
      danger
      @close="revokeId = null"
      @confirm="revokeConfirmed"
    />
  </div>
</template>
