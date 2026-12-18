<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useForm } from '@/composables/useForm'
import { onboardInstitutionSchema } from '@/api/schemas'
import { institutionsApi } from '@/api/modules/institutions'
import { useUiStore } from '@/stores/ui'
import UiCard from '@/components/ui/UiCard.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiAlert from '@/components/ui/UiAlert.vue'

const router = useRouter()
const ui = useUiStore()
const token = sessionStorage.getItem('cbcpoint.onboarding') ?? ''

const CATEGORY_OPTIONS: Array<[string, string]> = [
  ['pre_primary', 'ECDE / Pre-Primary'],
  ['primary', 'Primary'],
  ['junior_school', 'Junior Secondary'],
  ['senior_school', 'Secondary'],
  ['tvet', 'TVET'],
  ['college', 'College'],
  ['university', 'University'],
  ['special_college', 'Special College'],
  ['other', 'Other'],
]

const { values, errors, submitting, submit } = useForm(onboardInstitutionSchema, {
  name: '',
  registrationNumber: '',
  category: 'primary',
  countyOrState: '',
  town: '',
  address: '',
  email: '',
  phone: '',
})

async function onboard() {
  await submit(async (data) =>
    ui.runActivity(
      {
        eventName: 'Setting up school',
        loadingTitle: 'Setting up school…',
        loadingMessage: `Creating portal for ${String(data.name || 'your school')}.`,
        successTitle: 'School created',
        successMessage: 'Your school portal is ready. Sign in as its owner.',
        primaryLabel: 'Go to sign in',
        onPrimary: () => {
          sessionStorage.removeItem('cbcpoint.onboarding')
          sessionStorage.removeItem('cbcpoint.signupRole')
          void router.push({ name: 'login' })
        },
      },
      async () => institutionsApi.onboardWithToken(data, token),
    ),
  )
}
</script>

<template>
  <UiCard title="Set up your school" subtitle="You will become the owner of this school portal.">
    <UiAlert v-if="!token" tone="error" class="mb-4">
      Your setup session expired. Please register again.
      <RouterLink to="/register" class="font-semibold underline">Back to registration</RouterLink>
    </UiAlert>
    <form v-else class="grid gap-3 sm:grid-cols-2" @submit.prevent="onboard">
      <UiInput label="School name" :model-value="String(values.name ?? '')" :error="errors.name" required
        @update:model-value="values.name = $event" />
      <UiInput label="Registration number" :model-value="String(values.registrationNumber ?? '')" :error="errors.registrationNumber" required
        @update:model-value="values.registrationNumber = $event" />
      <UiSelect label="Category (sets your billing tier)" :model-value="String(values.category ?? 'primary')"
        :options="(CATEGORY_OPTIONS as Array<[string, string]>).map(([value, label]) => ({ value, label }))"
        @update:model-value="values.category = $event" />
      <UiInput label="Email" :model-value="String(values.email ?? '')" type="email" :error="errors.email" required
        @update:model-value="values.email = $event" />
      <UiInput label="Phone" :model-value="String(values.phone ?? '')" :error="errors.phone" required
        @update:model-value="values.phone = $event" />
      <UiInput label="County" :model-value="String(values.countyOrState ?? '')" :error="errors.countyOrState" required
        @update:model-value="values.countyOrState = $event" />
      <UiInput label="Town" :model-value="String(values.town ?? '')" :error="errors.town" required
        @update:model-value="values.town = $event" />
      <UiInput label="Address" :model-value="String(values.address ?? '')" :error="errors.address" required
        @update:model-value="values.address = $event" />
      <div class="sm:col-span-2">
        <UiButton type="submit" variant="primary" :loading="submitting" class="w-full">Create school & continue</UiButton>
      </div>
    </form>
  </UiCard>
</template>
