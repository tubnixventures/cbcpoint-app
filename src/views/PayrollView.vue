<script setup lang="ts">
import { ref } from 'vue'
import { campusApi } from '@/api/modules/campus'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiTabs from '@/components/ui/UiTabs.vue'

const tab = ref('runs')
const runs = useResource(() => campusApi.payrollRuns())
const payslips = useResource(() => campusApi.payslips())
</script>

<template>
  <div>
    <PageHeader title="Payroll" subtitle="Monthly Kenya payroll runs and payslips." />
    <UiTabs v-model="tab" :tabs="[{ id: 'runs', label: 'Payroll runs' }, { id: 'slips', label: 'Payslips' }]" />
    <div class="mt-4">
      <UiCard v-if="tab === 'runs'">
        <UiTable :columns="[{ key: 'periodMonth', label: 'Period' }, { key: 'status', label: 'Status' }, { key: 'totalNet', label: 'Net pay' }]"
          :rows="runs.data.value ?? []" :loading="runs.loading.value" empty-text="No payroll runs yet.">
          <template #cell-status="{ value }">
            <UiBadge :tone="value === 'paid' ? 'green' : 'amber'">{{ value }}</UiBadge>
          </template>
        </UiTable>
      </UiCard>
      <UiCard v-else>
        <UiTable :columns="[{ key: 'staffId', label: 'Staff' }, { key: 'periodMonth', label: 'Period' }, { key: 'netPay', label: 'Net pay' }]"
          :rows="payslips.data.value ?? []" :loading="payslips.loading.value" empty-text="No payslips yet." />
      </UiCard>
    </div>
  </div>
</template>
