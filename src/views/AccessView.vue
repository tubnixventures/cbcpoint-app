<script setup lang="ts">
import { reactive, ref } from 'vue'
import { institutionsApi } from '@/api/modules/institutions'
import { useResource, cell } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiInput from '@/components/ui/UiInput.vue'

const ui = useUiStore()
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

const delinking = ref<Record<string, unknown> | null>(null)
const delinkBusy = ref(false)
const delinkForm = reactive({ reason: 'withdrawn', note: '' })

function openDelink(row: Record<string, unknown>) {
  delinking.value = row
  delinkForm.reason = 'withdrawn'
  delinkForm.note = ''
}

async function confirmDelink() {
  if (!delinking.value) return
  delinkBusy.value = true
  try {
    await institutionsApi.delinkMembership(String(delinking.value.id), {
      reason: delinkForm.reason,
      ...(delinkForm.note.trim() ? { note: delinkForm.note.trim() } : {}),
    })
    ui.notify('success', 'Member delinked. Learners stay alumni of this school.')
    delinking.value = null
    void memberships.reload()
    void audit.reload()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    delinkBusy.value = false
  }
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
        <UiTable :columns="[{ key: 'userId', label: 'User' }, { key: 'accountType', label: 'Portal' }, { key: 'status', label: 'Status' }, { key: '__actions', label: '' }]"
          :rows="memberships.data.value ?? []" :loading="memberships.loading.value" :error="memberships.error.value" empty-text="No memberships found."
          @retry="memberships.reload()">
          <template #cell-status="{ value }">
            <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ value }}</UiBadge>
          </template>
          <template #cell-__actions="{ row }">
            <UiButton v-if="String(row.status) !== 'deactivated'" variant="danger" class="!px-2.5 !py-1 !text-xs"
              @click="openDelink(row)">Delink</UiButton>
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
    <UiModal v-if="delinking" title="Delink member" @close="delinking = null">
      <p class="text-sm text-slate-600">
        This ends <strong class="font-mono text-xs">{{ String(delinking.userId) }}</strong>'s login link to
        this school. Learners keep an alumni footprint with their last class and grade.
      </p>
      <div class="mt-3 grid gap-3">
        <UiSelect label="Reason" :model-value="delinkForm.reason"
          :options="[
            { value: 'withdrawn', label: 'Withdrawn' },
            { value: 'graduated', label: 'Graduated' },
            { value: 'delinked', label: 'Delinked (login ended)' },
          ]"
          @update:model-value="delinkForm.reason = $event" />
        <UiInput label="Note (optional)" :model-value="delinkForm.note" @update:model-value="delinkForm.note = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="delinking = null">Cancel</UiButton>
        <UiButton variant="danger" :loading="delinkBusy" @click="confirmDelink">Delink member</UiButton>
      </template>
    </UiModal>
  </div>
</template>
