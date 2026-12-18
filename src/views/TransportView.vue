<script setup lang="ts">
import { ref } from 'vue'
import { campusApi } from '@/api/modules/campus'
import { useResource, cell } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'

const q = ref('')
const routes = useResource(() => campusApi.transportRoutes(q.value ? { q: q.value } : undefined))
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Transport" subtitle="Bus routes, manifests, and trip logs." />
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search routes or vehicles…" :loading="routes.loading.value"
        @search="routes.reload()" @clear="routes.reload()" />
    </div>
    <UiCard>
      <UiTable :columns="[{ key: 'name', label: 'Route' }, { key: 'vehicleRegistration', label: 'Vehicle' }, { key: 'stops', label: 'Stops' }]"
        :rows="routes.data.value ?? []" :loading="routes.loading.value" :error="routes.error.value" empty-text="No transport routes yet."
        @retry="routes.reload()">
        <template #cell-stops="{ row }">{{ Array.isArray(row.stops) ? row.stops.length : cell(row, 'stops') }}</template>
      </UiTable>
    </UiCard>
  </div>
</template>
