<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useForm } from '@/composables/useForm'
import { loginSchema } from '@/api/schemas'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import UiCard from '@/components/ui/UiCard.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiAlert from '@/components/ui/UiAlert.vue'

const router = useRoute()
const nav = useRouter()
const auth = useAuthStore()
const ui = useUiStore()
const useIdentifier = ref(false)

const { values, errors, submitting, submit } = useForm(loginSchema, { email: '', identifier: '', password: '' })

const membershipBlocked = computed(() => (auth.error ?? '').toLowerCase().includes('membership'))
const hasOnboardingToken = computed(() => Boolean(sessionStorage.getItem('cbcpoint.onboarding')))

async function login() {
  const res = await submit((data) => {
    const raw = String(values.email ?? '').trim()
    if (useIdentifier.value || !raw.includes('@')) {
      return auth.login({ identifier: raw, password: data.password })
    }
    return auth.login({ email: raw, password: data.password })
  }).catch(() => null)
  if (!res) return
  if ('subscriptionRequired' in res) {
    ui.notify('info', `Subscription renewal required: ${res.totalDue} ${res.currency} due.`)
    void nav.push({ name: 'subscription' })
    return
  }
  if (res.mfaRequired && res.mfaChallengeToken) {
    sessionStorage.setItem('cbcpoint.mfaChallenge', res.mfaChallengeToken)
    void nav.push({ name: 'mfa' })
    return
  }
  ui.notify('success', 'Welcome back')
  void nav.push(String(router.query.redirect ?? '/dashboard'))
}
</script>

<template>
  <UiCard title="Sign in to CBCPoint" subtitle="Use your email, learner birth certificate number, or staff ID.">
    <UiAlert v-if="auth.error" tone="error" class="mb-4">{{ auth.error }}</UiAlert>
    <UiAlert v-if="membershipBlocked" tone="info" class="mb-4">
      Your account exists but no school has linked it yet. School owners can set up their school to continue.
      <RouterLink v-if="hasOnboardingToken" to="/onboard-school" class="mt-2 block font-semibold underline">
        Continue school setup
      </RouterLink>
    </UiAlert>
    <form class="space-y-3" @submit.prevent="login">
      <UiInput
        :label="useIdentifier ? 'Birth certificate number or Staff ID' : 'Email or Birth certificate number'"
        :model-value="String(values.email ?? '')"
        :error="errors.email"
        type="text"
        autocomplete="username"
        placeholder="name@school.ac.ke or BC12345678"
        required
        @update:model-value="values.email = $event"
      />
      <UiInput label="Password" :model-value="String(values.password ?? '')" type="password"
        autocomplete="current-password" :error="errors.password" required
        @update:model-value="values.password = $event" />
      <UiButton type="submit" variant="primary" :loading="submitting || auth.busy" class="w-full">
        Sign in
      </UiButton>
    </form>
    <div class="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
      <button type="button" class="text-brand-600 hover:underline" @click="useIdentifier = !useIdentifier">
        {{ useIdentifier ? 'Sign in with email' : 'Use Birth Cert / Staff ID' }}
      </button>
      <RouterLink to="/password-reset" class="text-brand-600 hover:underline">Forgot password?</RouterLink>
    </div>
    <p class="mt-4 text-center text-sm text-slate-500">
      New here? <RouterLink to="/register" class="font-semibold text-brand-600 hover:underline">Create an account</RouterLink>
    </p>
  </UiCard>
</template>
