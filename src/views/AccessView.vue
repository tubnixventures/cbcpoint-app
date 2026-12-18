<script setup lang="ts">
import { ref } from 'vue'
import { institutionsApi } from '@/api/modules/institutions'
import { useResource, cell } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiBadge from '@/components/ui/UiBadge.vue'

const tab = ref('roles')
const q = ref('')
const roles = useResource(() => institutionsApi.roles(q.value ? { q: q.value } : undefined))
const memberships = useResource(() => institutionsApi.memberships(q.value ? { q: q.value } : undefined))
const audit = useResource(() => institutionsApi.auditLogs({ limit: '50', ...(q.value ? { q: q.value } : {}) }))

function reloadAll() {
  void roles.reload()
  void memberships.reload()
  void audit.reload()
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Roles & access" subtitle="Custom roles, memberships, and the audit trail." />
    <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <UiTabs v-model="tab" :tabs="[
        { id: 'roles', label: 'Roles' },
        { id: 'memberships', label: 'Memberships' },
        { id: 'audit', label: 'Audit logs' },
      ]" />
      <div class="w-full min-w-0 sm:max-w-sm">
        <SearchBar v-model="q" placeholder="Search roles, users, audit actions…" @search="reloadAll" @clear="reloadAll" />
      </div>
    </div>
    <div>
      <UiCard v-if="tab === 'roles'">
        <UiTable :columns="[{ key: 'name', label: 'Role' }, { key: 'code', label: 'Code' }, { key: 'description', label: 'Description' }]"
          :rows="roles.data.value ?? []" :loading="roles.loading.value" :error="roles.error.value" empty-text="No roles found."
          @retry="roles.reload()" />
      </UiCard>
      <UiCard v-if="tab === 'memberships'">
        <UiTable :columns="[{ key: 'userId', label: 'User' }, { key: 'accountType', label: 'Portal' }, { key: 'status', label: 'Status' }]"
          :rows="memberships.data.value ?? []" :loading="memberships.loading.value" :error="memberships.error.value" empty-text="No memberships found."
          @retry="memberships.reload()">
          <template #cell-status="{ value }">
            <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ value }}</UiBadge>
          </template>
        </UiTable>
      </UiCard>
      <UiCard v-if="tab === 'audit'">
        <UiTable :columns="[{ key: 'action', label: 'Action' }, { key: 'resourceType', label: 'Resource' }, { key: 'createdAt', label: 'When' }]"
          :rows="audit.data.value ?? []" :loading="audit.loading.value" :error="audit.error.value" empty-text="No audit entries found."
          @retry="audit.reload()">
          <template #cell-createdAt="{ row }">{{ cell(row, 'createdAt').slice(0, 16).replace('T', ' ') }}</template>
        </UiTable>
      </UiCard>
    </div>
  </div>
</template>
