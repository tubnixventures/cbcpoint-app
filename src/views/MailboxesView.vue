<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { mailApi } from '@/api/modules/mail'
import { useResource } from '@/composables/useResource'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiAlert from '@/components/ui/UiAlert.vue'
import UiErrorState from '@/components/ui/UiErrorState.vue'

const auth = useAuthStore()
const ui = useUiStore()
const iid = () => auth.context?.activeInstitutionId ?? ''
const isRoot = computed(() => Boolean(auth.context?.isInstitutionOwner || auth.can('institution.manage') || auth.can('*')))

const tab = ref('mine')
const q = ref('')

const list = useResource(() => mailApi.mailboxes(iid(), q.value ? { q: q.value } : undefined))
const auditList = useResource(async () => {
  if (!isRoot.value) return []
  try {
    return await mailApi.auditMailboxes(iid(), q.value ? { q: q.value } : undefined)
  } catch {
    return await mailApi.mailboxes(iid(), { includeAllStaff: 'true', ...(q.value ? { q: q.value } : {}) })
  }
})
const domains = useResource(() => mailApi.domains(iid()))

function rowsOf(v: unknown): Record<string, unknown>[] {
  if (Array.isArray(v)) return v as Record<string, unknown>[]
  const items = (v as { items?: unknown } | null)?.items
  return Array.isArray(items) ? (items as Record<string, unknown>[]) : []
}

const showCreate = ref(false)
const saving = ref(false)
const form = reactive({ domainId: '', address: '', displayName: '' })

function reloadAll() {
  void list.reload()
  if (isRoot.value) void auditList.reload()
}

async function create() {
  if (!form.domainId || !form.address || !form.displayName) {
    ui.notify('error', 'Domain, address, and display name are required.')
    return
  }
  saving.value = true
  try {
    const res = await ui.runActivity(
      {
        eventName: 'Creating mailbox',
        loadingTitle: 'Creating mailbox…',
        loadingMessage: `Provisioning ${form.address}.`,
        successTitle: 'Mailbox created',
        successMessage: `${form.address} is ready to send and receive school email.`,
      },
      async () => mailApi.createMailbox({ institutionId: iid(), ...form }),
    )
    if (res) {
      showCreate.value = false
      reloadAll()
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="School email" subtitle="Mailboxes on your custom domains and institution-wide staff inbox audit.">
      <template #actions>
        <UiButton variant="primary" @click="showCreate = true">New mailbox</UiButton>
      </template>
    </PageHeader>

    <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <UiTabs
        v-if="isRoot"
        v-model="tab"
        :tabs="[
          { id: 'mine', label: 'Mailboxes' },
          { id: 'audit', label: 'Staff Inboxes (Audit & Security)' },
        ]"
      />
      <div class="w-full min-w-0 sm:max-w-sm">
        <SearchBar v-model="q" placeholder="Search mailbox address or staff name…" @search="reloadAll" @clear="reloadAll" />
      </div>
    </div>

    <UiErrorState
      v-if="list.error.value && tab === 'mine'"
      title="Could not load mailboxes"
      :message="`${list.error.value} Is the email service running?`"
      @retry="list.reload()"
    />
    <UiCard v-else-if="tab === 'mine'">
      <UiTable
        :columns="[{ key: 'address', label: 'Address' }, { key: 'displayName', label: 'Name' }, { key: 'status', label: 'Status' }]"
        :rows="rowsOf(list.data.value)"
        :loading="list.loading.value"
        empty-text="No mailboxes yet."
      >
        <template #cell-status="{ value }">
          <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ value }}</UiBadge>
        </template>
        <template #actions="{ row }">
          <RouterLink :to="`/mail/${row.id}`" class="btn-secondary !px-3 !py-1.5">Open</RouterLink>
        </template>
      </UiTable>
    </UiCard>

    <template v-else>
      <UiAlert tone="info">
        Institution root audit view — inspect any staff member's inbox, sent mail, and folders for compliance and security.
      </UiAlert>
      <UiCard>
        <UiTable
          :columns="[
            { key: 'ownerName', label: 'Staff Member' },
            { key: 'address', label: 'Address' },
            { key: 'displayName', label: 'Display Name' },
            { key: 'status', label: 'Status' },
          ]"
          :rows="rowsOf(auditList.data.value)"
          :loading="auditList.loading.value"
          :error="auditList.error.value"
          empty-text="No staff mailboxes found."
          @retry="auditList.reload()"
        >
          <template #cell-ownerName="{ row }">
            {{ row.ownerName ?? row.staffName ?? row.displayName ?? '—' }}
          </template>
          <template #cell-status="{ value }">
            <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ value }}</UiBadge>
          </template>
          <template #actions="{ row }">
            <RouterLink :to="`/mail/${row.id}?audit=1`" class="btn-secondary !px-3 !py-1.5">Audit inbox</RouterLink>
          </template>
        </UiTable>
      </UiCard>
    </template>

    <UiModal v-if="showCreate" title="New mailbox" @close="showCreate = false">
      <div class="grid gap-3">
        <UiSelect label="Domain" :model-value="form.domainId"
          :options="rowsOf(domains.data.value).map((d) => ({ value: String(d.id), label: String(d.domain ?? d.id) }))"
          @update:model-value="form.domainId = $event" />
        <UiInput label="Address" :model-value="form.address" placeholder="info@school.ac.ke" required
          @update:model-value="form.address = $event" />
        <UiInput label="Display name" :model-value="form.displayName" placeholder="School Office" required
          @update:model-value="form.displayName = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showCreate = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="saving" @click="create">Create</UiButton>
      </template>
    </UiModal>
  </div>
</template>
