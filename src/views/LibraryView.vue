<script setup lang="ts">
import { peopleApi } from '@/api/modules/people'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'

const list = useResource(() => peopleApi.libraryResources())
</script>

<template>
  <div>
    <PageHeader title="Library" subtitle="Digital resources and downloads." />
    <UiCard>
      <UiTable :columns="[{ key: 'title', label: 'Title' }, { key: 'category', label: 'Category' }, { key: 'visibility', label: 'Visible to' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" empty-text="No library resources yet.">
        <template #cell-visibility="{ value }">
          <UiBadge :tone="value === 'teachers_only' ? 'amber' : 'blue'">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
  </div>
</template>
