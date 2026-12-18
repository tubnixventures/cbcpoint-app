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

async function performLogin() {
  const errHolder: { error: Error | null } = { error: null }
  const res = await submit(async (data) => {
    const raw = String(values.email ?? '').trim()
    ui.startActivity({
      stage: 'loading',
      eventName: 'Signing in',
      title: 'Verifying your credentials…',
      message: 'Checking your account and portal access.',
    })
    try {
      if (useIdentifier.value || !raw.includes('@')) {
        return await auth.login({ identifier: raw, password: data.password })
      }
      return await auth.login({ email: raw, password: data.password })
    } catch (err) {
      errHolder.error = err instanceof Error ? err : new Error(String(err))
      throw err
    }
  }).catch((err) => {
    errHolder.error = errHolder.error ?? (err instanceof Error ? err : new Error(String(err)))
    return null
  })

  if (!res) {
    if (errHolder.error || auth.error) {
      const msg = errHolder.error?.message || auth.error || 'Invalid credentials.'
      const isPasswordFailure = /password|credential|invalid|unauthorized|incorrect/i.test(msg)
      ui.failActivity({
        eventName: 'Signing in',
        title: isPasswordFailure ? 'Invalid password or credentials' : 'Sign in failed',
        message: msg,
        retryLabel: 'Try again',
        onRetry: () => {
          ui.closeActivity()
          values.password = ''
        },
        secondaryAction: {
          label: 'Reset password',
          onClick: () => {
            const raw = String(values.email ?? '').trim()
            void nav.push({ name: 'password-reset', query: raw.includes('@') ? { email: raw } : undefined })
          },
        },
        showDashboardOnFail: true,
      })
    } else {
      ui.closeActivity()
    }
    return
  }

  ui.closeActivity()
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
    <form class="space-y-3" @submit.prevent="performLogin">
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
