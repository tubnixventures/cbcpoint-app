<script setup lang="ts">
import { peopleApi } from '@/api/modules/people'
import { useResource, cell } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'

const ui = useUiStore()
const list = useResource(() => peopleApi.notifications({ limit: '50' }))

async function markRead(id: string) {
  try {
    await peopleApi.markNotificationRead(id)
    void list.reload()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  }
}
</script>

<template>
  <div>
    <PageHeader title="Notifications" subtitle="Announcements and alerts addressed to you." />
    <UiCard>
      <UiTable :columns="[{ key: 'title', label: 'Message' }, { key: 'createdAt', label: 'When' }, { key: 'readAt', label: 'State' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" empty-text="You are all caught up.">
        <template #cell-createdAt="{ row }">{{ cell(row, 'createdAt').slice(0, 16).replace('T', ' ') }}</template>
        <template #cell-readAt="{ value }">
          <UiBadge :tone="value === '—' ? 'blue' : 'slate'">{{ value === '—' ? 'Unread' : 'Read' }}</UiBadge>
        </template>
        <template #actions="{ row }">
          <UiButton v-if="!row.readAt" variant="ghost" @click="markRead(String(row.id))">Mark read</UiButton>
        </template>
      </UiTable>
    </UiCard>
  </div>
</template>
