<script setup lang="ts">
import { peopleApi } from '@/api/modules/people'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'

const list = useResource(() => peopleApi.conversations())
</script>

<template>
  <div>
    <PageHeader title="Messages" subtitle="Moderated conversations across the school." />
    <UiCard>
      <UiTable :columns="[{ key: 'title', label: 'Conversation' }, { key: 'type', label: 'Type' }, { key: 'updatedAt', label: 'Updated' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" empty-text="No conversations yet." />
    </UiCard>
  </div>
</template>
