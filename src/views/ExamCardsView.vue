<script setup lang="ts">
import { campusApi } from '@/api/modules/campus'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'

const list = useResource(() => campusApi.examCampaigns())
</script>

<template>
  <div>
    <PageHeader title="Exam cards" subtitle="Fee-clearance campaigns and download eligibility." />
    <UiCard>
      <UiTable :columns="[{ key: 'name', label: 'Campaign' }, { key: 'termId', label: 'Term' }, { key: 'status', label: 'Status' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" empty-text="No exam card campaigns yet.">
        <template #cell-status="{ value }">
          <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
  </div>
</template>
