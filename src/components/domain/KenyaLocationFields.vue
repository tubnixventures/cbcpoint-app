<script setup lang="ts">
import { computed } from 'vue'
import {
  getRegions,
  getCountiesForRegion,
  getConstituenciesForCounty,
  getWardsForConstituency,
} from '@/data/kenyaAdmin'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiInput from '@/components/ui/UiInput.vue'

const props = withDefaults(
  defineProps<{
    region: string
    county: string
    constituency: string
    ward: string
    village?: string
    showVillage?: boolean
    required?: boolean
    villageRequired?: boolean
    errors?: Record<string, string | undefined>
  }>(),
  {
    village: '',
    showVillage: true,
    required: false,
    villageRequired: false,
    errors: () => ({}),
  },
)

const emit = defineEmits<{
  (e: 'update:region', v: string): void
  (e: 'update:county', v: string): void
  (e: 'update:constituency', v: string): void
  (e: 'update:ward', v: string): void
  (e: 'update:village', v: string): void
}>()

const regionOptions = computed(() => [
  { value: '', label: 'Select region' },
  ...getRegions().map((r) => ({ value: r, label: r })),
])

const countyOptions = computed(() => [
  { value: '', label: props.region ? 'Select county' : 'Select region first' },
  ...getCountiesForRegion(props.region).map((c) => ({ value: c.name, label: c.name })),
])

const constituencyOptions = computed(() => [
  { value: '', label: props.county ? 'Select constituency' : 'Select county first' },
  ...getConstituenciesForCounty(props.county, props.region).map((c) => ({ value: c.name, label: c.name })),
])

const wardOptions = computed(() => [
  { value: '', label: props.constituency ? 'Select ward' : 'Select constituency first' },
  ...getWardsForConstituency(props.constituency, props.county, props.region).map((w) => ({ value: w, label: w })),
])

function onRegionChange(val: string) {
  emit('update:region', val)
  emit('update:county', '')
  emit('update:constituency', '')
  emit('update:ward', '')
}

function onCountyChange(val: string) {
  emit('update:county', val)
  emit('update:constituency', '')
  emit('update:ward', '')
}

function onConstituencyChange(val: string) {
  emit('update:constituency', val)
  emit('update:ward', '')
}
</script>

<template>
  <div class="grid gap-3 sm:grid-cols-2">
    <UiSelect
      :label="required ? 'Region *' : 'Region'"
      :model-value="region"
      :options="regionOptions"
      :error="errors?.region"
      @update:model-value="onRegionChange"
    />
    <UiSelect
      :label="required ? 'County *' : 'County'"
      :model-value="county"
      :options="countyOptions"
      :disabled="!region"
      :error="errors?.county"
      @update:model-value="onCountyChange"
    />
    <UiSelect
      :label="required ? 'Constituency *' : 'Constituency'"
      :model-value="constituency"
      :options="constituencyOptions"
      :disabled="!county"
      :error="errors?.constituency"
      @update:model-value="onConstituencyChange"
    />
    <UiSelect
      :label="required ? 'Ward *' : 'Ward'"
      :model-value="ward"
      :options="wardOptions"
      :disabled="!constituency"
      :error="errors?.ward"
      @update:model-value="emit('update:ward', $event)"
    />
    <div v-if="showVillage" class="sm:col-span-2">
      <UiInput
        label="Village / Estate"
        :model-value="village"
        :required="villageRequired || required"
        placeholder="e.g. Kiharu Village or Kapsoya Estate"
        hint="Required for learner safety and emergency traceability."
        :error="errors?.village"
        @update:model-value="emit('update:village', $event)"
      />
    </div>
  </div>
</template>
