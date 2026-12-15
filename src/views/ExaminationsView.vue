<script setup lang="ts">
import { operationsApi } from '@/api/modules/operations'
import { useResource, cell } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'

const list = useResource(() => operationsApi.examinations())
</script>

<template>
  <div>
    <PageHeader title="Examinations" subtitle="Supervised exams and timed attempts." />
    <UiCard>
      <UiTable
        :columns="[
          { key: 'title', label: 'Exam' },
          { key: 'durationMinutes', label: 'Minutes' },
          { key: 'status', label: 'Status' },
          { key: 'totalMarks', label: 'Marks' },
        ]"
        :rows="list.data.value ?? []"
        :loading="list.loading.value"
        empty-text="No examinations yet."
      >
        <template #cell-status="{ value }">
          <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ cell({ v: value }, 'v') }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
  </div>
</template>
