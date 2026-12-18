<script setup lang="ts">
import { computed, ref } from 'vue'
import { operationsApi } from '@/api/modules/operations'
import { academicsApi } from '@/api/modules/academics'
import { useAuthStore } from '@/stores/auth'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiAlert from '@/components/ui/UiAlert.vue'

const auth = useAuthStore()
const tab = ref('results')
const q = ref('')

const results = useResource(() => operationsApi.results(q.value ? { q: q.value } : undefined))
const reportCards = useResource(() => operationsApi.reportCards(q.value ? { q: q.value } : undefined))
const history = useResource(() =>
  academicsApi.studentHistory(auth.context?.userId ?? 'me', q.value ? { q: q.value } : undefined),
)

const historyRows = computed(() => {
  const val = history.data.value
  if (Array.isArray(val)) return val as Record<string, unknown>[]
  const records = (val as Record<string, unknown> | null)?.records
  if (Array.isArray(records)) return records as Record<string, unknown>[]
  const enrollments = (val as Record<string, unknown> | null)?.enrollments
  if (Array.isArray(enrollments)) return enrollments as Record<string, unknown>[]
  return []
})

function searchAll() {
  void results.reload()
  void reportCards.reload()
  void history.reload()
}
</script>

<template>
  <div>
    <PageHeader
      title="Results & previous education"
      subtitle="Current marks, moderation workflow, report cards, and previous school history."
    />
    <UiAlert v-if="!auth.hasInstitution && auth.portal === 'student'" tone="info" class="mb-4">
      Showing your previous education records across schools you have attended.
    </UiAlert>
    <div class="mb-4 flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <UiTabs
        v-model="tab"
        :tabs="[
          { id: 'results', label: 'Results' },
          { id: 'cards', label: 'Report cards' },
          { id: 'history', label: 'Previous education' },
        ]"
      />
      <div class="w-full min-w-0 sm:max-w-sm">
        <SearchBar v-model="q" placeholder="Search exams, grades, schools…" @search="searchAll" @clear="searchAll" />
      </div>
    </div>
    <div>
      <UiCard v-if="tab === 'results'">
        <UiTable
          :columns="[
            { key: 'examTitle', label: 'Exam' },
            { key: 'percentage', label: '%' },
            { key: 'gradeLabel', label: 'Grade' },
            { key: 'workflowState', label: 'State' },
          ]"
          :rows="results.data.value ?? []"
          :loading="results.loading.value"
          :error="results.error.value"
          empty-text="No results found."
          @retry="results.reload()"
        >
          <template #cell-workflowState="{ value }">
            <UiBadge :tone="value === 'published' ? 'green' : 'amber'">{{ value }}</UiBadge>
          </template>
        </UiTable>
      </UiCard>
      <UiCard v-else-if="tab === 'cards'">
        <UiTable
          :columns="[
            { key: 'id', label: 'Report' },
            { key: 'institutionName', label: 'School' },
            { key: 'status', label: 'Status' },
          ]"
          :rows="reportCards.data.value ?? []"
          :loading="reportCards.loading.value"
          :error="reportCards.error.value"
          empty-text="No report cards found."
          @retry="reportCards.reload()"
        />
      </UiCard>
      <UiCard v-else title="Previous education & academic history" subtitle="Completed classes, terms, and past school enrollments.">
        <UiTable
          :columns="[
            { key: 'institutionName', label: 'School' },
            { key: 'academicYearLabel', label: 'Year' },
            { key: 'className', label: 'Level / Class' },
            { key: 'status', label: 'Status' },
          ]"
          :rows="historyRows"
          :loading="history.loading.value"
          :error="history.error.value"
          empty-text="No previous education records found yet."
          @retry="history.reload()"
        />
      </UiCard>
    </div>
  </div>
</template>
