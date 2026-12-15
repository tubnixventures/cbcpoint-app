<script setup lang="ts">
import { ref } from 'vue'
import { operationsApi } from '@/api/modules/operations'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiTabs from '@/components/ui/UiTabs.vue'

const tab = ref('results')
const results = useResource(() => operationsApi.results())
const reportCards = useResource(() => operationsApi.reportCards())
</script>

<template>
  <div>
    <PageHeader title="Results" subtitle="Marks, moderation workflow, and report cards." />
    <UiTabs v-model="tab" :tabs="[{ id: 'results', label: 'Results' }, { id: 'cards', label: 'Report cards' }]" />
    <div class="mt-4">
      <UiCard v-if="tab === 'results'">
        <UiTable
          :columns="[
            { key: 'examTitle', label: 'Exam' },
            { key: 'percentage', label: '%' },
            { key: 'gradeLabel', label: 'Grade' },
            { key: 'workflowState', label: 'State' },
          ]"
          :rows="results.data.value ?? []"
          :loading="results.loading.value"
          empty-text="No results yet."
        >
          <template #cell-workflowState="{ value }">
            <UiBadge :tone="value === 'published' ? 'green' : 'amber'">{{ value }}</UiBadge>
          </template>
        </UiTable>
      </UiCard>
      <UiCard v-else>
        <UiTable :columns="[{ key: 'id', label: 'Report' }, { key: 'status', label: 'Status' }]"
          :rows="reportCards.data.value ?? []" :loading="reportCards.loading.value" empty-text="No report cards yet." />
      </UiCard>
    </div>
  </div>
</template>
