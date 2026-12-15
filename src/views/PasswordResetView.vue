<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { authApi } from '@/api/modules/auth'
import { useUiStore } from '@/stores/ui'
import UiCard from '@/components/ui/UiCard.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiAlert from '@/components/ui/UiAlert.vue'

const router = useRouter()
const ui = useUiStore()
const step = ref<'request' | 'confirm'>('request')
const email = ref('')
const code = ref('')
const newPassword = ref('')
const busy = ref(false)
const message = ref<string | null>(null)
const failure = ref<string | null>(null)

async function request() {
  busy.value = true
  failure.value = null
  try {
    await authApi.requestPasswordReset(email.value.trim())
    message.value = 'If that email exists, a reset code is on its way.'
    step.value = 'confirm'
  } catch (err) {
    failure.value = (err as Error).message
  } finally {
    busy.value = false
  }
}

async function confirm() {
  busy.value = true
  failure.value = null
  try {
    await authApi.confirmPasswordReset({ email: email.value.trim(), code: code.value.trim(), newPassword: newPassword.value })
    ui.notify('success', 'Password reset. Please sign in.')
    void router.push({ name: 'login' })
  } catch (err) {
    failure.value = (err as Error).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UiCard title="Reset your password" subtitle="We will email you a one-time reset code.">
    <UiAlert v-if="failure" tone="error" class="mb-4">{{ failure }}</UiAlert>
    <UiAlert v-if="message" tone="success" class="mb-4">{{ message }}</UiAlert>
    <form v-if="step === 'request'" class="space-y-3" @submit.prevent="request">
      <UiInput label="Email address" :model-value="email" type="email" autocomplete="email" required
        @update:model-value="email = $event" />
      <UiButton type="submit" variant="primary" :loading="busy" class="w-full">Send reset code</UiButton>
    </form>
    <form v-else class="space-y-3" @submit.prevent="confirm">
      <UiInput label="Reset code" :model-value="code" autocomplete="one-time-code" required
        @update:model-value="code = $event" />
      <UiInput label="New password" :model-value="newPassword" type="password" autocomplete="new-password"
        required @update:model-value="newPassword = $event" />
      <UiButton type="submit" variant="primary" :loading="busy" class="w-full">Set new password</UiButton>
    </form>
    <p class="mt-4 text-center text-sm text-slate-500">
      <RouterLink to="/login" class="font-semibold text-brand-600 hover:underline">Back to sign in</RouterLink>
    </p>
  </UiCard>
</template>
