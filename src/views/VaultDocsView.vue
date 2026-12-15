<script setup lang="ts">
import { campusApi } from '@/api/modules/campus'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'

const list = useResource(() => campusApi.vaultDocuments())
</script>

<template>
  <div>
    <PageHeader title="Document vault" subtitle="Birth certificates and permanent personal documents." />
    <UiCard>
      <UiTable :columns="[{ key: 'title', label: 'Document' }, { key: 'documentType', label: 'Type' }, { key: 'status', label: 'Status' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" empty-text="No vault documents yet.">
        <template #cell-status="{ value }">
          <UiBadge :tone="value === 'verified' ? 'green' : 'slate'">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
  </div>
</template>
