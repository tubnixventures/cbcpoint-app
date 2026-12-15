<script setup lang="ts">
import { computed } from 'vue'
import { useForm } from '@/composables/useForm'
import { onboardInstitutionSchema } from '@/api/schemas'
import { institutionsApi } from '@/api/modules/institutions'
import { useResource, cell } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'
import UiBadge from '@/components/ui/UiBadge.vue'

const ui = useUiStore()
const current = useResource(() => institutionsApi.current())
const contact = computed(() => (current.data.value?.contact ?? {}) as Record<string, unknown>)
const location = computed(() => (current.data.value?.location ?? {}) as Record<string, unknown>)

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
  try {
    const res = await submit(async (data) => institutionsApi.onboard(data))
    if (res) {
      ui.notify('success', 'School onboarded. Switch to the new portal to continue.')
      void current.reload()
    }
  } catch (err) {
    ui.notify('error', (err as Error).message)
  }
}
</script>

<template>
  <div>
    <PageHeader title="Institution" subtitle="School profile, or onboard a new school." />
    <UiSkeleton v-if="current.loading.value" :lines="5" />
    <UiCard v-else-if="current.data.value" :title="String(current.data.value.name)"
      :subtitle="`Reg: ${cell(current.data.value, 'registrationNumber')} · ${cell(current.data.value, 'category')}`">
      <template #actions>
        <UiBadge :tone="current.data.value.verificationStatus === 'verified' ? 'green' : 'amber'">
          {{ cell(current.data.value, 'verificationStatus') }}
        </UiBadge>
      </template>
      <dl class="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt class="text-slate-400">Email</dt><dd class="font-medium">{{ cell(contact, 'email') }}</dd></div>
        <div><dt class="text-slate-400">Phone</dt><dd class="font-medium">{{ cell(contact, 'phone') }}</dd></div>
        <div><dt class="text-slate-400">Town</dt><dd class="font-medium">{{ cell(location, 'town') }}</dd></div>
        <div><dt class="text-slate-400">Subscription</dt><dd class="font-medium">{{ cell(current.data.value, 'subscriptionTier') }}</dd></div>
      </dl>
    </UiCard>
    <UiCard title="Onboard a new school" subtitle="You become the owner of the new school portal.">
      <form class="grid gap-3 sm:grid-cols-2" @submit.prevent="onboard">
        <UiInput label="School name" :model-value="String(values.name ?? '')" :error="errors.name" required
          @update:model-value="values.name = $event" />
        <UiInput label="Registration number" :model-value="String(values.registrationNumber ?? '')" :error="errors.registrationNumber" required
          @update:model-value="values.registrationNumber = $event" />
        <UiSelect label="Category" :model-value="String(values.category ?? 'primary')"
          :options="['pre_primary', 'primary', 'junior_school', 'senior_school', 'college', 'university', 'other'].map((c) => ({ value: c, label: c }))"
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
          <UiButton type="submit" variant="primary" :loading="submitting">Onboard school</UiButton>
        </div>
      </form>
    </UiCard>
  </div>
</template>
