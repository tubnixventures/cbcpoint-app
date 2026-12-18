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

const tab = ref('runs')
const q = ref('')
const runs = useResource(() => campusApi.payrollRuns(q.value ? { q: q.value } : undefined))
const payslips = useResource(() => campusApi.payslips(q.value ? { q: q.value } : undefined))

function reloadAll() {
  void runs.reload()
  void payslips.reload()
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Payroll" subtitle="Monthly Kenya payroll runs and payslips." />
    <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <UiTabs v-model="tab" :tabs="[{ id: 'runs', label: 'Payroll runs' }, { id: 'slips', label: 'Payslips' }]" />
      <div class="w-full min-w-0 sm:max-w-sm">
        <SearchBar v-model="q" placeholder="Search period, staff, status…" @search="reloadAll" @clear="reloadAll" />
      </div>
    </div>
    <div>
      <UiCard v-if="tab === 'runs'">
        <UiTable :columns="[{ key: 'periodMonth', label: 'Period' }, { key: 'status', label: 'Status' }, { key: 'totalNet', label: 'Net pay' }]"
          :rows="runs.data.value ?? []" :loading="runs.loading.value" :error="runs.error.value" empty-text="No payroll runs yet."
          @retry="runs.reload()">
          <template #cell-status="{ value }">
            <UiBadge :tone="value === 'paid' ? 'green' : 'amber'">{{ value }}</UiBadge>
          </template>
        </UiTable>
      </UiCard>
      <UiCard v-else>
        <UiTable :columns="[{ key: 'staffId', label: 'Staff' }, { key: 'periodMonth', label: 'Period' }, { key: 'netPay', label: 'Net pay' }]"
          :rows="payslips.data.value ?? []" :loading="payslips.loading.value" :error="payslips.error.value" empty-text="No payslips yet."
          @retry="payslips.reload()" />
      </UiCard>
    </div>
  </div>
</template>
