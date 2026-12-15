<script setup lang="ts">
import { ref } from 'vue'
import { campusApi } from '@/api/modules/campus'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiTabs from '@/components/ui/UiTabs.vue'

const tab = ref('dorms')
const dorms = useResource(() => campusApi.dormitories())
const allocations = useResource(() => campusApi.allocations())
</script>

<template>
  <div>
    <PageHeader title="Boarding" subtitle="Dormitories, bed allocations, and clearance." />
    <UiTabs v-model="tab" :tabs="[{ id: 'dorms', label: 'Dormitories' }, { id: 'beds', label: 'Allocations' }]" />
    <div class="mt-4">
      <UiCard v-if="tab === 'dorms'">
        <UiTable :columns="[{ key: 'name', label: 'Dormitory' }, { key: 'genderCategory', label: 'Category' }, { key: 'capacity', label: 'Beds' }]"
          :rows="dorms.data.value ?? []" :loading="dorms.loading.value" empty-text="No dormitories yet." />
      </UiCard>
      <UiCard v-else>
        <UiTable :columns="[{ key: 'studentId', label: 'Student' }, { key: 'bedNumber', label: 'Bed' }, { key: 'clearanceStatus', label: 'Clearance' }]"
          :rows="allocations.data.value ?? []" :loading="allocations.loading.value" empty-text="No allocations yet.">
          <template #cell-clearanceStatus="{ value }">
            <UiBadge :tone="value === 'cleared' ? 'green' : 'amber'">{{ value }}</UiBadge>
          </template>
        </UiTable>
      </UiCard>
    </div>
  </div>
</template>
