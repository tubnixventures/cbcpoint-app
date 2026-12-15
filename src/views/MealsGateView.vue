<script setup lang="ts">
import { ref } from 'vue'
import { campusApi } from '@/api/modules/campus'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiTabs from '@/components/ui/UiTabs.vue'

const tab = ref('meals')
const cards = useResource(() => campusApi.mealCards())
const taps = useResource(() => campusApi.mealTransactions())
const passes = useResource(() => campusApi.gatePasses())
const logs = useResource(() => campusApi.gateLogs())
</script>

<template>
  <div>
    <PageHeader title="Meals & gate" subtitle="Meal cards, dining taps, passes, and gate logs." />
    <UiTabs v-model="tab" :tabs="[
      { id: 'meals', label: 'Meal cards' },
      { id: 'taps', label: 'Dining taps' },
      { id: 'passes', label: 'Gate passes' },
      { id: 'logs', label: 'Gate logs' },
    ]" />
    <div class="mt-4">
      <UiCard v-if="tab === 'meals'">
        <UiTable :columns="[{ key: 'cardNumber', label: 'Card' }, { key: 'balance', label: 'Balance' }, { key: 'status', label: 'Status' }]"
          :rows="cards.data.value ?? []" :loading="cards.loading.value" empty-text="No meal cards yet.">
          <template #cell-status="{ value }">
            <UiBadge :tone="value === 'active' ? 'green' : 'amber'">{{ value }}</UiBadge>
          </template>
        </UiTable>
      </UiCard>
      <UiCard v-if="tab === 'taps'">
        <UiTable :columns="[{ key: 'mealSession', label: 'Session' }, { key: 'mealPrice', label: 'Price' }, { key: 'servedAt', label: 'Served' }]"
          :rows="taps.data.value ?? []" :loading="taps.loading.value" empty-text="No dining taps yet." />
      </UiCard>
      <UiCard v-if="tab === 'passes'">
        <UiTable :columns="[{ key: 'studentId', label: 'Student' }, { key: 'passType', label: 'Type' }, { key: 'status', label: 'Status' }]"
          :rows="passes.data.value ?? []" :loading="passes.loading.value" empty-text="No gate passes yet." />
      </UiCard>
      <UiCard v-if="tab === 'logs'">
        <UiTable :columns="[{ key: 'studentId', label: 'Student' }, { key: 'direction', label: 'Direction' }, { key: 'createdAt', label: 'When' }]"
          :rows="logs.data.value ?? []" :loading="logs.loading.value" empty-text="No gate logs yet." />
      </UiCard>
    </div>
  </div>
</template>
