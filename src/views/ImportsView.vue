<script setup lang="ts">
import { campusApi } from '@/api/modules/campus'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'

const list = useResource(() => campusApi.importJobs())
</script>

<template>
  <div>
    <PageHeader title="Imports" subtitle="Bulk CSV jobs for students, results, and invoices." />
    <UiCard>
      <UiTable :columns="[{ key: 'kind', label: 'Kind' }, { key: 'rowCount', label: 'Rows' }, { key: 'status', label: 'Status' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" empty-text="No import jobs yet.">
        <template #cell-status="{ value }">
          <UiBadge :tone="value === 'completed' ? 'green' : value === 'failed' ? 'red' : 'amber'">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
  </div>
</template>
