<script setup lang="ts">
import { campusApi } from '@/api/modules/campus'
import { useResource, cell } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'

const routes = useResource(() => campusApi.transportRoutes())
</script>

<template>
  <div>
    <PageHeader title="Transport" subtitle="Bus routes, manifests, and trip logs." />
    <UiCard>
      <UiTable :columns="[{ key: 'name', label: 'Route' }, { key: 'vehicleRegistration', label: 'Vehicle' }, { key: 'stops', label: 'Stops' }]"
        :rows="routes.data.value ?? []" :loading="routes.loading.value" empty-text="No transport routes yet.">
        <template #cell-stops="{ row }">{{ Array.isArray(row.stops) ? row.stops.length : cell(row, 'stops') }}</template>
      </UiTable>
    </UiCard>
  </div>
</template>
