<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useForm } from '@/composables/useForm'
import { registerSchema } from '@/api/schemas'
import { authApi } from '@/api/modules/auth'
import { useUiStore } from '@/stores/ui'
import KenyaLocationFields from '@/components/domain/KenyaLocationFields.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiAlert from '@/components/ui/UiAlert.vue'

const router = useRouter()
const ui = useUiStore()
const failure = ref<string | null>(null)

const roleOptions = [
  { value: 'institution', title: 'School', desc: 'Own or run a school' },
  { value: 'parent', title: 'Parent', desc: 'Manage & link your children' },
  { value: 'student', title: 'Learner', desc: 'Birth certificate signup' },
]

const nextSteps: Record<string, string> = {
  institution: 'After verifying your email you will set up your school, then sign in as its owner.',
  parent: 'After verifying, link or create your children from your dashboard, and reset their passwords anytime.',
  student:
    'Sign in with your birth certificate number or email. Even without an active school link, you can view your profile and previous education records.',
}

const { values, errors, submitting, submit } = useForm(registerSchema, {
  fullName: '',
  email: '',
  phone: '',
  birthCertificateNumber: '',
  password: '',
  role: 'institution',
  dateOfBirth: '',
  gender: '',
  region: '',
  county: '',
  constituency: '',
  ward: '',
  village: '',
  termsAccepted: false,
})

const nextStep = computed(() => nextSteps[String(values.role)] ?? '')

async function register() {
  failure.value = null
  await submit(async (data) => {
    const clean: Record<string, unknown> = Object.fromEntries(
      Object.entries(data).filter(([, v]) => v !== '' && v !== undefined),
    )
    if (data.role === 'student') {
      delete clean.phone
      clean.location = {
        region: data.region,
        county: data.county,
        constituency: data.constituency,
        ward: data.ward,
        village: data.village,
      }
    }
    function handleCreated(created: Awaited<ReturnType<typeof authApi.register>>) {
      const hasEmail = Boolean(String(data.email ?? '').trim())
      if (created?.onboardingToken && (data.role !== 'student' || hasEmail)) {
        sessionStorage.setItem('cbcpoint.onboarding', created.onboardingToken)
        sessionStorage.setItem('cbcpoint.signupRole', String(data.role))
        void router.push({ name: 'verify-email' })
        return
      }
      sessionStorage.removeItem('cbcpoint.onboarding')
      sessionStorage.removeItem('cbcpoint.signupRole')
      void router.push({ name: 'login' })
    }

    const created = await ui.runActivity(
      {
        eventName: 'Creating account',
        loadingTitle: 'Creating account…',
        loadingMessage:
          data.role === 'student'
            ? 'Registering learner profile with birth certificate and home location.'
            : 'Setting up your CBCPoint account.',
        successTitle: 'Account created',
        successMessage:
          data.role === 'student' && !String(data.email ?? '').trim()
            ? 'Your learner account is ready. Sign in with your birth certificate number.'
            : 'Account created successfully.',
        primaryLabel: 'Continue',
        onPrimary: () => {
          if (lastCreated) handleCreated(lastCreated)
        },
      },
      async () => {
        const result = await authApi.register({ ...clean, termsVersion: 'v1-2026-12-16' })
        lastCreated = result
        return result
      },
    )
    return created
  }).catch(() => null)
}
let lastCreated: Awaited<ReturnType<typeof authApi.register>> | null = null
</script>

<template>
  <UiCard title="Create your account" subtitle="One account works across every school you join.">
    <UiAlert v-if="failure" tone="error" class="mb-4">{{ failure }}</UiAlert>
    <form class="space-y-3" @submit.prevent="register">
      <div>
        <span class="mb-1 block text-sm font-medium text-slate-700">I am joining as <span class="text-red-500">*</span></span>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            v-for="r in roleOptions"
            :key="r.value"
            type="button"
            class="min-w-0 rounded-xl border px-3 py-2 text-left transition"
            :class="values.role === r.value ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500' : 'border-slate-200 bg-white hover:border-slate-300'"
            @click="values.role = r.value"
          >
            <span class="block text-sm font-semibold text-slate-800">{{ r.title }}</span>
            <span class="block text-xs text-slate-500">{{ r.desc }}</span>
          </button>
        </div>
      </div>

      <UiInput label="Full name" :model-value="String(values.fullName ?? '')" :error="errors.fullName"
        autocomplete="name" required @update:model-value="values.fullName = $event" />

      <div v-if="values.role === 'student'" class="grid gap-3 sm:grid-cols-2">
        <UiInput
          label="Birth certificate number"
          :model-value="String(values.birthCertificateNumber ?? '')"
          :error="errors.birthCertificateNumber"
          placeholder="e.g. BC12345678"
          hint="Used as your primary learner sign-in ID instead of a phone number."
          required
          @update:model-value="values.birthCertificateNumber = $event"
        />
        <UiInput
          label="Email address (optional)"
          :model-value="String(values.email ?? '')"
          type="email"
          :error="errors.email"
          autocomplete="email"
          hint="Optional — parents can reset your password from their dashboard."
          @update:model-value="values.email = $event"
        />
      </div>
      <UiInput
        v-else
        label="Email address"
        :model-value="String(values.email ?? '')"
        type="email"
        :error="errors.email"
        autocomplete="email"
        required
        @update:model-value="values.email = $event"
      />

      <div class="grid gap-3" :class="values.role !== 'student' ? 'sm:grid-cols-2' : ''">
        <UiInput
          v-if="values.role !== 'student'"
          :label="values.role === 'parent' ? 'Phone' : 'Phone (optional)'"
          :model-value="String(values.phone ?? '')"
          :error="errors.phone"
          autocomplete="tel"
          :required="values.role === 'parent'"
          @update:model-value="values.phone = $event"
        />
        <UiInput label="Password" :model-value="String(values.password ?? '')" type="password"
          :error="errors.password" autocomplete="new-password" required
          @update:model-value="values.password = $event" />
      </div>

      <template v-if="values.role === 'student'">
        <div class="grid gap-3 sm:grid-cols-2">
          <UiInput label="Date of birth" :model-value="String(values.dateOfBirth ?? '')" type="date"
            :error="errors.dateOfBirth" required @update:model-value="values.dateOfBirth = $event" />
          <UiSelect label="Gender (optional)" :model-value="String(values.gender ?? '')" :error="errors.gender"
            :options="[{ value: '', label: 'Prefer not to say' }, { value: 'M', label: 'Male' }, { value: 'F', label: 'Female' }, { value: 'Other', label: 'Other' }]"
            @update:model-value="values.gender = $event" />
        </div>
        <div class="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Home location (Region to Village — for learner safety & traceability)
          </p>
          <KenyaLocationFields
            :region="String(values.region ?? '')"
            :county="String(values.county ?? '')"
            :constituency="String(values.constituency ?? '')"
            :ward="String(values.ward ?? '')"
            :village="String(values.village ?? '')"
            required
            village-required
            :errors="errors"
            @update:region="values.region = $event"
            @update:county="values.county = $event"
            @update:constituency="values.constituency = $event"
            @update:ward="values.ward = $event"
            @update:village="values.village = $event"
          />
        </div>
      </template>

      <UiAlert tone="info">{{ nextStep }}</UiAlert>
      <p class="text-xs text-slate-400">Teachers and staff don't sign up here — your school administrator creates staff accounts.</p>
      <div>
        <label class="flex items-start gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            class="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            :checked="Boolean(values.termsAccepted)"
            :aria-invalid="Boolean(errors.termsAccepted)"
            required
            @change="values.termsAccepted = ($event.target as HTMLInputElement).checked"
          />
          <span>I agree to the <RouterLink to="/terms" target="_blank" class="font-semibold text-brand-600 underline">Terms and Conditions</RouterLink> and acknowledge the <RouterLink to="/privacy" target="_blank" class="font-semibold text-brand-600 underline">Privacy Policy</RouterLink>.</span>
        </label>
        <p v-if="errors.termsAccepted" class="mt-1 text-xs text-red-600" role="alert">{{ errors.termsAccepted }}</p>
      </div>
      <UiButton type="submit" variant="primary" :loading="submitting" class="w-full">Create account</UiButton>
    </form>
    <p class="mt-4 text-center text-sm text-slate-500">
      Already have an account? <RouterLink to="/login" class="font-semibold text-brand-600 hover:underline">Sign in</RouterLink>
    </p>
  </UiCard>
</template>
