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

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const ui = useUiStore()
const useStaffId = ref(false)

const { values, errors, submitting, submit } = useForm(loginSchema, { email: '', password: '' })

const membershipBlocked = computed(() => (auth.error ?? '').toLowerCase().includes('membership'))
const hasOnboardingToken = computed(() => Boolean(sessionStorage.getItem('cbcpoint.onboarding')))

async function login() {
  const res = await submit((data) =>
    auth.login(useStaffId.value ? { identifier: values.email, password: data.password } : data),
  ).catch(() => null)
  if (!res) return
  if ('subscriptionRequired' in res) {
    ui.notify('info', `Subscription renewal required: ${res.totalDue} ${res.currency} due.`)
    void router.push({ name: 'subscription' })
    return
  }
  if (res.mfaRequired && res.mfaChallengeToken) {
    sessionStorage.setItem('cbcpoint.mfaChallenge', res.mfaChallengeToken)
    void router.push({ name: 'mfa' })
    return
  }
  ui.notify('success', 'Welcome back')
  void router.push(String(route.query.redirect ?? '/dashboard'))
}

const demoAccounts = [
  { email: 'amina.wanjiku@cbcpoint.co.ke', label: 'School staff' },
  { email: 'david.kamau@cbcpoint.co.ke', label: 'Parent' },
]

function fillDemo(email: string) {
  useStaffId.value = false
  values.email = email
  values.password = 'Demo1234!'
}

async function seed() {
  try {
    await auth.seedDemo()
    ui.notify('success', 'Demo data ready. Pick an account below, then sign in.')
  } catch {
    /* message already in auth.error */
  }
}
</script>

<template>
  <UiCard title="Sign in to CBCPoint" subtitle="Use your school email or staff ID to continue.">
    <UiAlert v-if="auth.error" tone="error" class="mb-4">{{ auth.error }}</UiAlert>
    <UiAlert v-if="membershipBlocked" tone="info" class="mb-4">
      Your account exists but no school has linked it yet. Teachers, parents, and learners must be linked by
      their school administrator first. School owners can set up their school to continue.
      <RouterLink v-if="hasOnboardingToken" to="/onboard-school" class="mt-2 block font-semibold underline">
        Continue school setup
      </RouterLink>
    </UiAlert>
    <form class="space-y-3" @submit.prevent="login">
      <UiInput
        :label="useStaffId ? 'Staff ID (TSC or 10-digit code)' : 'Email address'"
        :model-value="String(values.email ?? '')"
        :error="errors.email"
        :type="useStaffId ? 'text' : 'email'"
        autocomplete="username"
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
      <button class="text-brand-600 hover:underline" @click="useStaffId = !useStaffId">
        {{ useStaffId ? 'Use email instead' : 'Use staff ID instead' }}
      </button>
      <RouterLink to="/password-reset" class="text-brand-600 hover:underline">Forgot password?</RouterLink>
    </div>
    <p class="mt-4 text-center text-sm text-slate-500">
      New here? <RouterLink to="/register" class="font-semibold text-brand-600 hover:underline">Create an account</RouterLink>
    </p>
  </UiCard>
  <UiCard title="Demo logins" subtitle="Password for both: Demo1234!" class="mt-4">
    <div class="space-y-2">
      <button
        v-for="d in demoAccounts"
        :key="d.email"
        type="button"
        class="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-sm hover:bg-slate-100"
        @click="fillDemo(d.email)"
      >
        <span class="truncate font-mono text-xs text-slate-700">{{ d.email }}</span>
        <span class="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">{{ d.label }}</span>
      </button>
    </div>
    <div class="mt-3">
      <UiButton variant="secondary" :loading="auth.busy" class="w-full" @click="seed">Seed demo data</UiButton>
    </div>
    <p class="mt-3 text-xs text-slate-400">Tap an account to fill the form, then Sign in. Needs a dev backend with sandbox enabled.</p>
  </UiCard>
</template>
