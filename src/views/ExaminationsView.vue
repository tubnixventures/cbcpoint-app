<script setup lang="ts">
import { ref } from 'vue'
import { operationsApi } from '@/api/modules/operations'
import { useResource, cell } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'

const q = ref('')
const list = useResource(() => operationsApi.examinations(q.value ? { q: q.value } : undefined))
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Examinations" subtitle="Supervised exams and timed attempts." />
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search examinations…" :loading="list.loading.value"
        @search="list.reload()" @clear="list.reload()" />
    </div>
    <UiCard>
      <UiTable
        :columns="[
          { key: 'title', label: 'Exam' },
          { key: 'durationMinutes', label: 'Minutes' },
          { key: 'status', label: 'Status' },
          { key: 'totalMarks', label: 'Marks' },
        ]"
        :rows="list.data.value ?? []"
        :loading="list.loading.value"
        :error="list.error.value"
        empty-text="No examinations yet."
        @retry="list.reload()"
      >
        <template #cell-status="{ value }">
          <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ cell({ v: value }, 'v') }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
  </div>
</template>
