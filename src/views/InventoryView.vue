<script setup lang="ts">
import { ref } from 'vue'
import { campusApi } from '@/api/modules/campus'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'

const q = ref('')
const list = useResource(() => campusApi.inventoryItems(q.value ? { q: q.value } : undefined))
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Inventory" subtitle="Textbooks, assets, issuances, and procurement." />
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search items, SKU, category…" :loading="list.loading.value"
        @search="list.reload()" @clear="list.reload()" />
    </div>
    <UiCard>
      <UiTable :columns="[{ key: 'name', label: 'Item' }, { key: 'sku', label: 'SKU' }, { key: 'quantity', label: 'Stock' }, { key: 'category', label: 'Category' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" :error="list.error.value" empty-text="No inventory items yet."
        @retry="list.reload()">
        <template #cell-quantity="{ value }">
          <UiBadge :tone="Number(value) > 0 ? 'green' : 'red'">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
  </div>
</template>
