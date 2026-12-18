<script setup lang="ts">
import { ref } from 'vue'
import { peopleApi } from '@/api/modules/people'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'

const q = ref('')
const list = useResource(() => peopleApi.libraryResources(q.value ? { q: q.value } : undefined))
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Library" subtitle="Digital resources and downloads." />
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search library resources…" :loading="list.loading.value"
        @search="list.reload()" @clear="list.reload()" />
    </div>
    <UiCard>
      <UiTable :columns="[{ key: 'title', label: 'Title' }, { key: 'category', label: 'Category' }, { key: 'visibility', label: 'Visible to' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" :error="list.error.value" empty-text="No library resources yet."
        @retry="list.reload()">
        <template #cell-visibility="{ value }">
          <UiBadge :tone="value === 'teachers_only' ? 'amber' : 'blue'">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
  </div>
</template>
