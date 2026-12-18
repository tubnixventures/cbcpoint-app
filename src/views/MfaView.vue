<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { authApi } from '@/api/modules/auth'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import UiCard from '@/components/ui/UiCard.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiAlert from '@/components/ui/UiAlert.vue'

const router = useRouter()
const auth = useAuthStore()
const ui = useUiStore()
const code = ref('')
const busy = ref(false)
const failure = ref<string | null>(null)

async function challenge() {
  const token = sessionStorage.getItem('cbcpoint.mfaChallenge') ?? ''
  if (!token) {
    failure.value = 'Your MFA session expired. Please sign in again.'
    return
  }
  busy.value = true
  failure.value = null
  try {
    await ui.runActivity(
      {
        eventName: 'Verifying 2FA code',
        loadingTitle: 'Verifying 2FA code…',
        loadingMessage: 'Validating your authenticator code.',
        successTitle: 'Two-factor check passed',
        successMessage: 'Verified. Sign in to continue to your dashboard.',
        primaryLabel: 'Continue to sign in',
        onPrimary: () => {
          sessionStorage.removeItem('cbcpoint.mfaChallenge')
          void router.push({ name: 'login' })
        },
      },
      async () => authApi.mfaChallenge({ mfaChallengeToken: token, code: code.value.trim() }),
    )
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UiCard title="Two-factor check" subtitle="Enter the 6-digit code from your authenticator app.">
    <UiAlert v-if="failure" tone="error" class="mb-4">{{ failure }}</UiAlert>
    <form class="space-y-3" @submit.prevent="challenge">
      <UiInput label="Authenticator code" :model-value="code" inputmode="numeric" maxlength="6"
        autocomplete="one-time-code" placeholder="123456" required @update:model-value="code = $event" />
      <UiButton type="submit" variant="primary" :loading="busy" class="w-full">Verify</UiButton>
    </form>
  </UiCard>
</template>
