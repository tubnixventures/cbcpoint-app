<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { authApi } from '@/api/modules/auth'
import { useResource, cell } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import AvatarUploader from '@/components/domain/AvatarUploader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiAlert from '@/components/ui/UiAlert.vue'

const auth = useAuthStore()
const ui = useUiStore()
const profileForm = reactive({ fullName: String(auth.profile?.fullName ?? ''), phone: String(auth.profile?.phone ?? '') })
const pw = reactive({ currentPassword: '', newPassword: '' })
const saving = ref(false)
const pwMsg = ref<string | null>(null)

const sessions = useResource(() => authApi.sessions())

async function saveProfile() {
  saving.value = true
  try {
    await authApi.updateProfile({ ...profileForm })
    await auth.fetchProfile()
    ui.notify('success', 'Profile updated')
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    saving.value = false
  }
}

async function changePassword() {
  pwMsg.value = null
  try {
    await authApi.changePassword({ ...pw })
    pwMsg.value = 'Password changed.'
    pw.currentPassword = ''
    pw.newPassword = ''
  } catch (err) {
    pwMsg.value = (err as Error).message
  }
}

async function revoke(id: string) {
  try {
    await authApi.revokeSession(id)
    ui.notify('success', 'Session revoked')
    void sessions.reload()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  }
}
</script>

<template>
  <div>
    <PageHeader title="My profile" subtitle="Your photo, contact details, security, and signed-in devices." />
    <div class="grid gap-4 lg:grid-cols-2">
      <UiCard title="Profile photo & details">
        <AvatarUploader />
        <div class="mt-4 grid gap-3">
          <UiInput label="Full name" :model-value="profileForm.fullName" @update:model-value="profileForm.fullName = $event" />
          <UiInput label="Phone" :model-value="profileForm.phone" @update:model-value="profileForm.phone = $event" />
          <div><UiButton variant="primary" :loading="saving" @click="saveProfile">Save changes</UiButton></div>
        </div>
      </UiCard>
      <div class="space-y-4">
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
        <UiCard title="Signed-in devices" subtitle="Revoke any session you do not recognise.">
          <UiTable :columns="[{ key: 'deviceLabel', label: 'Device' }, { key: 'lastActiveAt', label: 'Last active' }]"
            :rows="sessions.data.value ?? []" :loading="sessions.loading.value">
            <template #cell-lastActiveAt="{ row }">{{ cell(row, 'lastActiveAt').slice(0, 16).replace('T', ' ') }}</template>
            <template #actions="{ row }">
              <UiButton variant="ghost" @click="revoke(String(row.id))">Revoke</UiButton>
            </template>
          </UiTable>
        </UiCard>
      </div>
    </div>
  </div>
</template>
