<script setup lang="ts">
import { ref } from 'vue'
import { peopleApi } from '@/api/modules/people'
import { useResource, cell } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'

const ui = useUiStore()
const q = ref('')
const list = useResource(() => peopleApi.notifications({ limit: '50', ...(q.value ? { q: q.value } : {}) }))

async function markRead(id: string) {
  const res = await ui.runActivity(
    {
      eventName: 'Marking notification read',
      loadingTitle: 'Updating notification…',
      loadingMessage: 'Marking notification as read.',
      successTitle: 'Marked as read',
      successMessage: 'Notification updated.',
    },
    async () => peopleApi.markNotificationRead(id),
  )
  if (res !== null) void list.reload()
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Notifications" subtitle="Announcements and alerts addressed to you." />
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search notifications…" :loading="list.loading.value"
        @search="list.reload()" @clear="list.reload()" />
    </div>
    <UiCard>
      <UiTable :columns="[{ key: 'title', label: 'Message' }, { key: 'createdAt', label: 'When' }, { key: 'readAt', label: 'State' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" :error="list.error.value" empty-text="You are all caught up."
        @retry="list.reload()">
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
