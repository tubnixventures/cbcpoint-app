<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useForm } from '@/composables/useForm'
import { registerSchema } from '@/api/schemas'
import { authApi } from '@/api/modules/auth'
import { useUiStore } from '@/stores/ui'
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
  { value: 'parent', title: 'Parent', desc: 'Follow your children' },
  { value: 'student', title: 'Learner', desc: 'Enrolled at a school' },
]

const nextSteps: Record<string, string> = {
  institution: 'After verifying your email you will set up your school, then sign in as its owner.',
  parent: 'After verifying, link your first learner with their student ID, then sign in.',
  student: 'After verifying, your school links your account to your admission record, then you sign in.',
}

const { values, errors, submitting, submit } = useForm(registerSchema, {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  role: 'institution',
  dateOfBirth: '',
  gender: '',
  termsAccepted: false,
})

const nextStep = computed(() => nextSteps[String(values.role)] ?? '')

async function register() {
  failure.value = null
  try {
    const res = await submit(async (data) => {
      const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== '' && v !== undefined))
      return authApi.register({ ...clean, termsVersion: 'v1-2026-12-16' })
    })
    if (!res) return
    if (res.onboardingToken) sessionStorage.setItem('cbcpoint.onboarding', res.onboardingToken)
    sessionStorage.setItem('cbcpoint.signupRole', String(values.role))
    ui.notify('success', 'Account created. Verify your email to continue.')
    void router.push({ name: 'verify-email' })
  } catch (err) {
    failure.value = (err as Error).message
  }
}
</script>

<template>
  <UiCard title="Create your account" subtitle="One account works across every school you join.">
    <UiAlert v-if="failure" tone="error" class="mb-4">{{ failure }}</UiAlert>
    <form class="space-y-3" @submit.prevent="register">
      <div>
        <span class="mb-1 block text-sm font-medium text-slate-700">I am joining as <span class="text-red-500">*</span></span>
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="r in roleOptions"
            :key="r.value"
            type="button"
            class="rounded-xl border px-3 py-2 text-left transition"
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
      <UiInput label="Email address" :model-value="String(values.email ?? '')" type="email"
        :error="errors.email" autocomplete="email" required @update:model-value="values.email = $event" />
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput :label="values.role === 'parent' ? 'Phone' : 'Phone (optional)'"
          :model-value="String(values.phone ?? '')" :error="errors.phone"
          autocomplete="tel" :required="values.role === 'parent'" @update:model-value="values.phone = $event" />
        <UiInput label="Password" :model-value="String(values.password ?? '')" type="password"
          :error="errors.password" autocomplete="new-password" required
          @update:model-value="values.password = $event" />
      </div>
      <div v-if="values.role === 'student'" class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Date of birth" :model-value="String(values.dateOfBirth ?? '')" type="date"
          :error="errors.dateOfBirth" required @update:model-value="values.dateOfBirth = $event" />
        <UiSelect label="Gender (optional)" :model-value="String(values.gender ?? '')" :error="errors.gender"
          :options="[{ value: '', label: 'Prefer not to say' }, { value: 'M', label: 'Male' }, { value: 'F', label: 'Female' }, { value: 'Other', label: 'Other' }]"
          @update:model-value="values.gender = $event" />
      </div>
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
