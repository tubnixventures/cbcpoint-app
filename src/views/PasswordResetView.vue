<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authApi } from '@/api/modules/auth'
import { useUiStore } from '@/stores/ui'
import UiCard from '@/components/ui/UiCard.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiAlert from '@/components/ui/UiAlert.vue'

const route = useRoute()
const router = useRouter()
const ui = useUiStore()
const step = ref<'request' | 'confirm'>('request')
const email = ref('')
const code = ref('')
const newPassword = ref('')
const busy = ref(false)
const message = ref<string | null>(null)
const failure = ref<string | null>(null)

onMounted(() => {
  const qEmail = route.query.email
  if (typeof qEmail === 'string' && qEmail.trim()) email.value = qEmail.trim()
})

async function request() {
  busy.value = true
  failure.value = null
  const res = await ui.runActivity(
    {
      eventName: 'Sending password reset code',
      loadingTitle: 'Sending reset code…',
      loadingMessage: `Dispatching a one-time code to ${email.value.trim()}.`,
      successTitle: 'Reset code sent',
      successMessage: 'Check your email inbox for your one-time password reset code.',
      primaryLabel: 'Enter code',
    },
    async () => authApi.requestPasswordReset(email.value.trim()),
  )
  busy.value = false
  if (res !== null) {
    message.value = 'If that email exists, a reset code is on its way.'
    step.value = 'confirm'
  }
}

async function confirm() {
  busy.value = true
  failure.value = null
  const res = await ui.runActivity(
    {
      eventName: 'Resetting password',
      loadingTitle: 'Updating password…',
      loadingMessage: 'Securing your account with the new password.',
      successTitle: 'Password reset successful',
      successMessage: 'Your password has been updated. You can now sign in with your new password.',
      primaryLabel: 'Go to sign in',
      onPrimary: () => {
        void router.push({ name: 'login' })
      },
    },
    async () => authApi.confirmPasswordReset({ email: email.value.trim(), code: code.value.trim(), newPassword: newPassword.value }),
  )
  busy.value = false
  if (res !== null) {
    void router.push({ name: 'login' })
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
