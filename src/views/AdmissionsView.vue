<script setup lang="ts">
import { ref } from 'vue'
import { campusApi } from '@/api/modules/campus'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'

const q = ref('')
const list = useResource(() => campusApi.applications(q.value ? { q: q.value } : undefined))
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Admissions" subtitle="Prospective applications, offers, and enrollment." />
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search applicant name or app number…" :loading="list.loading.value"
        @search="list.reload()" @clear="list.reload()" />
    </div>
    <UiCard>
      <UiTable :columns="[{ key: 'applicantFullName', label: 'Applicant' }, { key: 'applicationNumber', label: 'App No' }, { key: 'status', label: 'Status' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" :error="list.error.value" empty-text="No applications yet."
        @retry="list.reload()">
        <template #cell-status="{ value }">
          <UiBadge :tone="value === 'enrolled' ? 'green' : value === 'offered' ? 'blue' : 'amber'">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
  </div>
</template>
