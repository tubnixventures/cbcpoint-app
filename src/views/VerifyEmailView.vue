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
const code = ref('')
const busy = ref(false)
const failure = ref<string | null>(null)

async function verify() {
  const token = sessionStorage.getItem('cbcpoint.onboarding') ?? ''
  if (!token) {
    failure.value = 'Your onboarding session expired. Please register again.'
    return
  }
  if (code.value.trim().length < 4) {
    failure.value = 'Enter the verification code from your email.'
    return
  }
  busy.value = true
  failure.value = null
  const role = sessionStorage.getItem('cbcpoint.signupRole') ?? 'institution'
  const nextRoute = role === 'institution' ? 'onboard-school' : role === 'parent' ? 'link-child' : 'login'
  const successHint =
    role === 'institution'
      ? 'Email verified. Continue to set up your school.'
      : role === 'parent'
        ? 'Email verified. Link your first learner or skip to sign in.'
        : 'Email verified. You can now sign in to your account.'
  try {
    await ui.runActivity(
      {
        eventName: 'Verifying email',
        loadingTitle: 'Verifying email…',
        loadingMessage: 'Confirming your verification code.',
        successTitle: 'Email verified',
        successMessage: successHint,
        primaryLabel: 'Continue',
        onPrimary: () => {
          if (nextRoute === 'login') {
            sessionStorage.removeItem('cbcpoint.onboarding')
            sessionStorage.removeItem('cbcpoint.signupRole')
          }
          void router.push({ name: nextRoute })
        },
      },
      async () => authApi.verifyEmail(code.value.trim(), token),
    )
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UiCard title="Verify your email" subtitle="Enter the code we sent to your inbox.">
    <UiAlert v-if="failure" tone="error" class="mb-4">{{ failure }}</UiAlert>
    <form class="space-y-3" @submit.prevent="verify">
      <UiInput label="Verification code" :model-value="code" placeholder="8-character code"
        autocomplete="one-time-code" required @update:model-value="code = $event" />
      <UiButton type="submit" variant="primary" :loading="busy" class="w-full">Verify email</UiButton>
    </form>
  </UiCard>
</template>
