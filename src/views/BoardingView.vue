<script setup lang="ts">
import { ref } from 'vue'
import { campusApi } from '@/api/modules/campus'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiTabs from '@/components/ui/UiTabs.vue'

const tab = ref('dorms')
const q = ref('')
const dorms = useResource(() => campusApi.dormitories(q.value ? { q: q.value } : undefined))
const allocations = useResource(() => campusApi.allocations(q.value ? { q: q.value } : undefined))

function reloadAll() {
  void dorms.reload()
  void allocations.reload()
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Boarding" subtitle="Dormitories, bed allocations, and clearance." />
    <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <UiTabs v-model="tab" :tabs="[{ id: 'dorms', label: 'Dormitories' }, { id: 'beds', label: 'Allocations' }]" />
      <div class="w-full min-w-0 sm:max-w-sm">
        <SearchBar v-model="q" placeholder="Search dorms, beds, students…" @search="reloadAll" @clear="reloadAll" />
      </div>
    </div>
    <div>
      <UiCard v-if="tab === 'dorms'">
        <UiTable :columns="[{ key: 'name', label: 'Dormitory' }, { key: 'genderCategory', label: 'Category' }, { key: 'capacity', label: 'Beds' }]"
          :rows="dorms.data.value ?? []" :loading="dorms.loading.value" :error="dorms.error.value" empty-text="No dormitories yet."
          @retry="dorms.reload()" />
      </UiCard>
      <UiCard v-else>
        <UiTable :columns="[{ key: 'studentId', label: 'Student' }, { key: 'bedNumber', label: 'Bed' }, { key: 'clearanceStatus', label: 'Clearance' }]"
          :rows="allocations.data.value ?? []" :loading="allocations.loading.value" :error="allocations.error.value" empty-text="No allocations yet."
          @retry="allocations.reload()">
          <template #cell-clearanceStatus="{ value }">
            <UiBadge :tone="value === 'cleared' ? 'green' : 'amber'">{{ value }}</UiBadge>
          </template>
        </UiTable>
      </UiCard>
    </div>
  </div>
</template>
