<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useForm } from '@/composables/useForm'
import { onboardInstitutionSchema } from '@/api/schemas'
import { institutionsApi } from '@/api/modules/institutions'
import { useAuthStore } from '@/stores/auth'
import { useInstitutionStore } from '@/stores/institution'
import { cell } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import KenyaLocationFields from '@/components/domain/KenyaLocationFields.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiTable from '@/components/ui/UiTable.vue'

const auth = useAuthStore()
const ui = useUiStore()
const inst = useInstitutionStore()

const modulesSaving = ref(false)
const enabledSet = ref<Set<string>>(new Set())

async function loadModules() {
  if (!auth.hasInstitution || !auth.can('institution.manage')) return
  await inst.fetchModules(true)
  enabledSet.value = new Set(inst.enabledModules ?? inst.moduleCatalog.map((m) => m.key))
}

function toggleModule(key: string, on: boolean) {
  const next = new Set(enabledSet.value)
  if (on) next.add(key)
  else next.delete(key)
  enabledSet.value = next
}

async function saveModules() {
  modulesSaving.value = true
  try {
    await institutionsApi.updateConfig({ enabledModules: Array.from(enabledSet.value) })
    await inst.fetchModules(true)
    ui.notify('success', 'School services updated. Navigation follows the enabled services.')
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    modulesSaving.value = false
  }
}

const currentData = ref<Record<string, unknown> | null>(null)
const currentLoading = ref(false)
const contact = computed(() => (currentData.value?.contact ?? {}) as Record<string, unknown>)
const location = computed(() => (currentData.value?.location ?? {}) as Record<string, unknown>)

const searchFilters = reactive({
  q: '',
  category: '',
  verificationStatus: '',
  region: '',
  county: '',
  constituency: '',
  ward: '',
})
const searchResults = ref<Record<string, unknown>[]>([])
const searching = ref(false)
const hasSearched = ref(false)
const searchError = ref<string | null>(null)

async function loadCurrent() {
  if (!auth.hasInstitution) return
  currentLoading.value = true
  try {
    currentData.value = await institutionsApi.current()
  } catch {
    currentData.value = null
  } finally {
    currentLoading.value = false
  }
}

async function runSearch() {
  searching.value = true
  hasSearched.value = true
  searchError.value = null
  try {
    const query = Object.fromEntries(
      Object.entries(searchFilters).filter(([, v]) => String(v).trim() !== ''),
    ) as Record<string, string>
    searchResults.value = await institutionsApi.search(query)
  } catch (err) {
    searchError.value = (err as Error).message
    searchResults.value = []
  } finally {
    searching.value = false
  }
}

function resetSearch() {
  searchFilters.q = ''
  searchFilters.category = ''
  searchFilters.verificationStatus = ''
  searchFilters.region = ''
  searchFilters.county = ''
  searchFilters.constituency = ''
  searchFilters.ward = ''
  void runSearch()
}

onMounted(() => {
  void loadCurrent()
  void runSearch()
  void loadModules()
})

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
  await submit(async (data) => {
    const res = await ui.runActivity(
      {
        eventName: 'Onboarding school',
        loadingTitle: 'Onboarding school…',
        loadingMessage: `Registering ${String(data.name || 'new school')} portal.`,
        successTitle: 'School onboarded',
        successMessage: 'School onboarded. Switch to the new portal to continue.',
      },
      async () => institutionsApi.onboard(data),
    )
    if (res) void loadCurrent()
    return res
  })
}

function formatLocation(row: Record<string, unknown>): string {
  const loc = (row.location ?? {}) as Record<string, unknown>
  const parts = [
    row.ward ?? loc.ward,
    row.constituency ?? loc.constituency,
    row.county ?? row.countyOrState ?? loc.county ?? loc.countyOrState,
    row.region ?? loc.region,
    row.town ?? loc.town,
  ]
    .map((v) => (v ? String(v) : ''))
    .filter(Boolean)
  return parts.length ? parts.join(', ') : '—'
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader
      title="Institution & school directory"
      subtitle="Search schools across Kenya by name, level, verification, or administrative hierarchy, or manage your school."
    />

    <UiSkeleton v-if="currentLoading" :lines="4" />
    <UiCard v-else-if="currentData" :title="String(currentData.name)"
      :subtitle="`Reg: ${cell(currentData, 'registrationNumber')} · ${cell(currentData, 'category')}`">
      <template #actions>
        <UiBadge :tone="currentData.verificationStatus === 'verified' ? 'green' : 'amber'">
          {{ cell(currentData, 'verificationStatus') }}
        </UiBadge>
      </template>
      <dl class="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt class="text-slate-400">Email</dt><dd class="font-medium">{{ cell(contact, 'email') }}</dd></div>
        <div><dt class="text-slate-400">Phone</dt><dd class="font-medium">{{ cell(contact, 'phone') }}</dd></div>
        <div><dt class="text-slate-400">Town</dt><dd class="font-medium">{{ cell(location, 'town') }}</dd></div>
        <div><dt class="text-slate-400">Subscription</dt><dd class="font-medium">{{ cell(currentData, 'subscriptionTier') }}</dd></div>
      </dl>
    </UiCard>

    <UiCard v-if="auth.can('institution.manage') && auth.hasInstitution" title="School services"
      subtitle="Switch service modules on or off. Navigation, routes, and dashboards follow these switches.">
      <UiSkeleton v-if="!inst.moduleCatalog.length" :lines="4" />
      <div v-else class="grid gap-2 sm:grid-cols-2">
        <label v-for="m in inst.moduleCatalog" :key="m.key"
          class="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm transition hover:border-brand-300">
          <input type="checkbox" class="mt-1" :checked="enabledSet.has(m.key)"
            @change="toggleModule(m.key, ($event.target as HTMLInputElement).checked)" />
          <span>
            <strong class="block text-slate-900">{{ m.label }}</strong>
            <span class="text-slate-500">{{ m.description }}</span>
          </span>
        </label>
      </div>
      <div class="mt-4">
        <UiButton variant="primary" :loading="modulesSaving" @click="saveModules">Save services</UiButton>
      </div>
    </UiCard>

    <UiCard title="Search institutions" subtitle="Filter by keyword, category, verification status, region, county, constituency, and ward.">
      <form class="space-y-3" @submit.prevent="runSearch">
        <div class="grid gap-3 sm:grid-cols-3">
          <UiInput
            label="Keyword (name, reg no, town, email)"
            :model-value="searchFilters.q"
            placeholder="e.g. Mombasa Ridge or REG-101"
            @update:model-value="searchFilters.q = $event"
          />
          <UiSelect
            label="Category / Level"
            :model-value="searchFilters.category"
            :options="[
              { value: '', label: 'All levels' },
              ...['pre_primary', 'primary', 'junior_school', 'senior_school', 'tvet', 'college', 'university', 'special_college', 'other'].map((c) => ({ value: c, label: c })),
            ]"
            @update:model-value="searchFilters.category = $event"
          />
          <UiSelect
            label="Verification status"
            :model-value="searchFilters.verificationStatus"
            :options="[
              { value: '', label: 'All statuses' },
              { value: 'verified', label: 'Verified' },
              { value: 'pending', label: 'Pending' },
            ]"
            @update:model-value="searchFilters.verificationStatus = $event"
          />
        </div>
        <KenyaLocationFields
          :region="searchFilters.region"
          :county="searchFilters.county"
          :constituency="searchFilters.constituency"
          :ward="searchFilters.ward"
          :show-village="false"
          @update:region="searchFilters.region = $event"
          @update:county="searchFilters.county = $event"
          @update:constituency="searchFilters.constituency = $event"
          @update:ward="searchFilters.ward = $event"
        />
        <div class="flex flex-wrap gap-2">
          <UiButton type="submit" variant="primary" :loading="searching">Search schools</UiButton>
          <UiButton type="button" variant="ghost" @click="resetSearch">Reset filters</UiButton>
        </div>
      </form>
      <div class="mt-4">
        <UiTable
          :columns="[
            { key: 'name', label: 'School' },
            { key: 'registrationNumber', label: 'Reg No' },
            { key: 'category', label: 'Category' },
            { key: 'location', label: 'Location' },
            { key: 'verificationStatus', label: 'Verified' },
            { key: 'id', label: 'School ID' },
          ]"
          :rows="searchResults"
          :loading="searching"
          :error="searchError"
          :empty-text="hasSearched ? 'No institutions match your search criteria.' : 'Use filters above to search schools.'"
          @retry="runSearch"
        >
          <template #cell-location="{ row }">{{ formatLocation(row) }}</template>
          <template #cell-verificationStatus="{ value }">
            <UiBadge :tone="value === 'verified' ? 'green' : 'amber'">{{ value }}</UiBadge>
          </template>
        </UiTable>
      </div>
    </UiCard>

    <UiCard v-if="auth.portal === 'institution'" title="Onboard a new school" subtitle="You become the owner of the new school portal.">
      <form class="grid gap-3 sm:grid-cols-2" @submit.prevent="onboard">
        <UiInput label="School name" :model-value="String(values.name ?? '')" :error="errors.name" required
          @update:model-value="values.name = $event" />
        <UiInput label="Registration number" :model-value="String(values.registrationNumber ?? '')" :error="errors.registrationNumber" required
          @update:model-value="values.registrationNumber = $event" />
        <UiSelect label="Category" :model-value="String(values.category ?? 'primary')"
          :options="['pre_primary', 'primary', 'junior_school', 'senior_school', 'tvet', 'college', 'university', 'other'].map((c) => ({ value: c, label: c }))"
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
