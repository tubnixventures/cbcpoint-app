<script setup lang="ts">
import { ref } from 'vue'
import { campusApi } from '@/api/modules/campus'
import { useResource, cell } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiTabs from '@/components/ui/UiTabs.vue'

const tab = ref('schedule')
const schedule = useResource(() => campusApi.mySchedule())
const facilities = useResource(() => campusApi.facilities())

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
</script>

<template>
  <div>
    <PageHeader title="Timetable" subtitle="Your weekly schedule and campus facilities." />
    <UiTabs v-model="tab" :tabs="[{ id: 'schedule', label: 'My schedule' }, { id: 'facilities', label: 'Facilities' }]" />
    <div class="mt-4">
      <UiCard v-if="tab === 'schedule'">
        <UiTable :columns="[{ key: 'dayOfWeek', label: 'Day' }, { key: 'startTime', label: 'Starts' }, { key: 'endTime', label: 'Ends' }, { key: 'subjectId', label: 'Subject' }]"
          :rows="schedule.data.value ?? []" :loading="schedule.loading.value" empty-text="No scheduled lessons yet.">
          <template #cell-dayOfWeek="{ row }">{{ DAYS[Number(cell(row, 'dayOfWeek'))] ?? cell(row, 'dayOfWeek') }}</template>
        </UiTable>
      </UiCard>
      <UiCard v-else>
        <UiTable :columns="[{ key: 'name', label: 'Room' }, { key: 'type', label: 'Type' }, { key: 'capacity', label: 'Seats' }]"
          :rows="facilities.data.value ?? []" :loading="facilities.loading.value" empty-text="No facilities yet." />
      </UiCard>
    </div>
  </div>
</template>
