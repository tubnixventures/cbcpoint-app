<script setup lang="ts">
import { ref } from 'vue'
import { peopleApi } from '@/api/modules/people'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'

const q = ref('')
const list = useResource(() => peopleApi.conversations(q.value ? { q: q.value } : undefined))
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Messages" subtitle="Moderated conversations across the school." />
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search conversations…" :loading="list.loading.value"
        @search="list.reload()" @clear="list.reload()" />
    </div>
    <UiCard>
      <UiTable :columns="[{ key: 'title', label: 'Conversation' }, { key: 'type', label: 'Type' }, { key: 'updatedAt', label: 'Updated' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" :error="list.error.value" empty-text="No conversations yet."
        @retry="list.reload()" />
    </UiCard>
  </div>
</template>
