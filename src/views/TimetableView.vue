<script setup lang="ts">
import { ref } from 'vue'
import { campusApi } from '@/api/modules/campus'
import { useResource, cell } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiTabs from '@/components/ui/UiTabs.vue'

const tab = ref('schedule')
const q = ref('')
const schedule = useResource(() => campusApi.mySchedule(q.value ? { q: q.value } : undefined))
const facilities = useResource(() => campusApi.facilities(q.value ? { q: q.value } : undefined))

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function reloadAll() {
  void schedule.reload()
  void facilities.reload()
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Timetable" subtitle="Your weekly schedule and campus facilities." />
    <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <UiTabs v-model="tab" :tabs="[{ id: 'schedule', label: 'My schedule' }, { id: 'facilities', label: 'Facilities' }]" />
      <div class="w-full min-w-0 sm:max-w-sm">
        <SearchBar v-model="q" placeholder="Search schedule or facilities…" @search="reloadAll" @clear="reloadAll" />
      </div>
    </div>
    <div>
      <UiCard v-if="tab === 'schedule'">
        <UiTable :columns="[{ key: 'dayOfWeek', label: 'Day' }, { key: 'startTime', label: 'Starts' }, { key: 'endTime', label: 'Ends' }, { key: 'subjectId', label: 'Subject' }]"
          :rows="schedule.data.value ?? []" :loading="schedule.loading.value" :error="schedule.error.value" empty-text="No scheduled lessons yet."
          @retry="schedule.reload()">
          <template #cell-dayOfWeek="{ row }">{{ DAYS[Number(cell(row, 'dayOfWeek'))] ?? cell(row, 'dayOfWeek') }}</template>
        </UiTable>
      </UiCard>
      <UiCard v-else>
        <UiTable :columns="[{ key: 'name', label: 'Room' }, { key: 'type', label: 'Type' }, { key: 'capacity', label: 'Seats' }]"
          :rows="facilities.data.value ?? []" :loading="facilities.loading.value" :error="facilities.error.value" empty-text="No facilities yet."
          @retry="facilities.reload()" />
      </UiCard>
    </div>
  </div>
</template>
