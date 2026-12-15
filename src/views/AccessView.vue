<script setup lang="ts">
import { ref } from 'vue'
import { institutionsApi } from '@/api/modules/institutions'
import { useResource, cell } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiBadge from '@/components/ui/UiBadge.vue'

const tab = ref('roles')
const roles = useResource(() => institutionsApi.roles())
const memberships = useResource(() => institutionsApi.memberships())
const audit = useResource(() => institutionsApi.auditLogs({ limit: '50' }))
</script>

<template>
  <div>
    <PageHeader title="Roles & access" subtitle="Custom roles, memberships, and the audit trail." />
    <UiTabs v-model="tab" :tabs="[
      { id: 'roles', label: 'Roles' },
      { id: 'memberships', label: 'Memberships' },
      { id: 'audit', label: 'Audit logs' },
    ]" />
    <div class="mt-4">
      <UiCard v-if="tab === 'roles'">
        <UiTable :columns="[{ key: 'name', label: 'Role' }, { key: 'code', label: 'Code' }, { key: 'description', label: 'Description' }]"
          :rows="roles.data.value ?? []" :loading="roles.loading.value" empty-text="No roles found." />
      </UiCard>
      <UiCard v-if="tab === 'memberships'">
        <UiTable :columns="[{ key: 'userId', label: 'User' }, { key: 'accountType', label: 'Portal' }, { key: 'status', label: 'Status' }]"
          :rows="memberships.data.value ?? []" :loading="memberships.loading.value" empty-text="No memberships found.">
          <template #cell-status="{ value }">
            <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ value }}</UiBadge>
          </template>
        </UiTable>
      </UiCard>
      <UiCard v-if="tab === 'audit'">
        <UiTable :columns="[{ key: 'action', label: 'Action' }, { key: 'resourceType', label: 'Resource' }, { key: 'createdAt', label: 'When' }]"
          :rows="audit.data.value ?? []" :loading="audit.loading.value" empty-text="No audit entries found.">
          <template #cell-createdAt="{ row }">{{ cell(row, 'createdAt').slice(0, 16).replace('T', ' ') }}</template>
        </UiTable>
      </UiCard>
    </div>
  </div>
</template>
