<script setup lang="ts">
import { reactive, ref } from 'vue'
import { mailApi } from '@/api/modules/mail'
import { useResource } from '@/composables/useResource'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiAlert from '@/components/ui/UiAlert.vue'

const auth = useAuthStore()
const ui = useUiStore()
const iid = () => auth.context?.activeInstitutionId ?? ''
const list = useResource(() => mailApi.mailboxes(iid()))
const domains = useResource(() => mailApi.domains(iid()))

function rowsOf(v: unknown): Record<string, unknown>[] {
  if (Array.isArray(v)) return v as Record<string, unknown>[]
  const items = (v as { items?: unknown } | null)?.items
  return Array.isArray(items) ? (items as Record<string, unknown>[]) : []
}
const showCreate = ref(false)
const saving = ref(false)
const form = reactive({ domainId: '', address: '', displayName: '' })

async function create() {
  if (!form.domainId || !form.address || !form.displayName) {
    ui.notify('error', 'Domain, address, and display name are required.')
    return
  }
  saving.value = true
  try {
    await mailApi.createMailbox({ institutionId: iid(), ...form })
    ui.notify('success', 'Mailbox created')
    showCreate.value = false
    void list.reload()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <PageHeader title="School email" subtitle="Mailboxes on your custom domains.">
      <template #actions>
        <UiButton variant="primary" @click="showCreate = true">New mailbox</UiButton>
      </template>
    </PageHeader>
    <UiAlert v-if="list.error.value" tone="error" class="mb-4">
      {{ list.error.value }} Is the email service running?
    </UiAlert>
    <UiCard v-else>
      <UiTable :columns="[{ key: 'address', label: 'Address' }, { key: 'displayName', label: 'Name' }, { key: 'status', label: 'Status' }]"
        :rows="rowsOf(list.data.value)" :loading="list.loading.value" empty-text="No mailboxes yet.">
        <template #cell-status="{ value }">
          <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ value }}</UiBadge>
        </template>
        <template #actions="{ row }">
          <RouterLink :to="`/mail/${row.id}`" class="btn-secondary !px-3 !py-1.5">Open</RouterLink>
        </template>
      </UiTable>
    </UiCard>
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
