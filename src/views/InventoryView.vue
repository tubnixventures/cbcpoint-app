<script setup lang="ts">
import { campusApi } from '@/api/modules/campus'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'

const list = useResource(() => campusApi.inventoryItems())
</script>

<template>
  <div>
    <PageHeader title="Inventory" subtitle="Textbooks, assets, issuances, and procurement." />
    <UiCard>
      <UiTable :columns="[{ key: 'name', label: 'Item' }, { key: 'sku', label: 'SKU' }, { key: 'quantity', label: 'Stock' }, { key: 'category', label: 'Category' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" empty-text="No inventory items yet.">
        <template #cell-quantity="{ value }">
          <UiBadge :tone="Number(value) > 0 ? 'green' : 'red'">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
  </div>
</template>
