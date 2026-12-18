<script setup lang="ts">
import { ref } from 'vue'
import { campusApi } from '@/api/modules/campus'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiTabs from '@/components/ui/UiTabs.vue'

const tab = ref('meals')
const q = ref('')
const cards = useResource(() => campusApi.mealCards(q.value ? { q: q.value } : undefined))
const taps = useResource(() => campusApi.mealTransactions(q.value ? { q: q.value } : undefined))
const passes = useResource(() => campusApi.gatePasses(q.value ? { q: q.value } : undefined))
const logs = useResource(() => campusApi.gateLogs(q.value ? { q: q.value } : undefined))

function reloadAll() {
  void cards.reload()
  void taps.reload()
  void passes.reload()
  void logs.reload()
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Meals & gate" subtitle="Meal cards, dining taps, passes, and gate logs." />
    <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <UiTabs v-model="tab" :tabs="[
        { id: 'meals', label: 'Meal cards' },
        { id: 'taps', label: 'Dining taps' },
        { id: 'passes', label: 'Gate passes' },
        { id: 'logs', label: 'Gate logs' },
      ]" />
      <div class="w-full min-w-0 sm:max-w-sm">
        <SearchBar v-model="q" placeholder="Search cards, passes, student ID…" @search="reloadAll" @clear="reloadAll" />
      </div>
    </div>
    <div>
      <UiCard v-if="tab === 'meals'">
        <UiTable :columns="[{ key: 'cardNumber', label: 'Card' }, { key: 'balance', label: 'Balance' }, { key: 'status', label: 'Status' }]"
          :rows="cards.data.value ?? []" :loading="cards.loading.value" :error="cards.error.value" empty-text="No meal cards yet."
          @retry="cards.reload()">
          <template #cell-status="{ value }">
            <UiBadge :tone="value === 'active' ? 'green' : 'amber'">{{ value }}</UiBadge>
          </template>
        </UiTable>
      </UiCard>
      <UiCard v-if="tab === 'taps'">
        <UiTable :columns="[{ key: 'mealSession', label: 'Session' }, { key: 'mealPrice', label: 'Price' }, { key: 'servedAt', label: 'Served' }]"
          :rows="taps.data.value ?? []" :loading="taps.loading.value" :error="taps.error.value" empty-text="No dining taps yet."
          @retry="taps.reload()" />
      </UiCard>
      <UiCard v-if="tab === 'passes'">
        <UiTable :columns="[{ key: 'studentId', label: 'Student' }, { key: 'passType', label: 'Type' }, { key: 'status', label: 'Status' }]"
          :rows="passes.data.value ?? []" :loading="passes.loading.value" :error="passes.error.value" empty-text="No gate passes yet."
          @retry="passes.reload()" />
      </UiCard>
      <UiCard v-if="tab === 'logs'">
        <UiTable :columns="[{ key: 'studentId', label: 'Student' }, { key: 'direction', label: 'Direction' }, { key: 'createdAt', label: 'When' }]"
          :rows="logs.data.value ?? []" :loading="logs.loading.value" :error="logs.error.value" empty-text="No gate logs yet."
          @retry="logs.reload()" />
      </UiCard>
    </div>
  </div>
</template>
