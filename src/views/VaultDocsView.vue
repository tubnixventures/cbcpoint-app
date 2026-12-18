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
const list = useResource(() => campusApi.vaultDocuments(q.value ? { q: q.value } : undefined))
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Document vault" subtitle="Birth certificates and permanent personal documents." />
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search vault documents…" :loading="list.loading.value"
        @search="list.reload()" @clear="list.reload()" />
    </div>
    <UiCard>
      <UiTable :columns="[{ key: 'title', label: 'Document' }, { key: 'documentType', label: 'Type' }, { key: 'status', label: 'Status' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" :error="list.error.value" empty-text="No vault documents yet."
        @retry="list.reload()">
        <template #cell-status="{ value }">
          <UiBadge :tone="value === 'verified' ? 'green' : 'slate'">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
  </div>
</template>
