<script setup lang="ts">
import { campusApi } from '@/api/modules/campus'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'

const list = useResource(() => campusApi.applications())
</script>

<template>
  <div>
    <PageHeader title="Admissions" subtitle="Prospective applications, offers, and enrollment." />
    <UiCard>
      <UiTable :columns="[{ key: 'applicantFullName', label: 'Applicant' }, { key: 'applicationNumber', label: 'App No' }, { key: 'status', label: 'Status' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" empty-text="No applications yet.">
        <template #cell-status="{ value }">
          <UiBadge :tone="value === 'enrolled' ? 'green' : value === 'offered' ? 'blue' : 'amber'">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
  </div>
</template>
