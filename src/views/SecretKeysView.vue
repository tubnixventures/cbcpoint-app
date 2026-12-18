<script setup lang="ts">
import { reactive, ref } from 'vue'
import { secretsApi } from '@/api/modules/secrets'
import { useResource } from '@/composables/useResource'
import { useInstitutionStore } from '@/stores/institution'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import SecretKeyForm from '@/components/domain/SecretKeyForm.vue'
import PaymentReadinessCards from '@/components/domain/PaymentReadinessCards.vue'
import ConfirmModal from '@/components/domain/ConfirmModal.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'

const ui = useUiStore()
const inst = useInstitutionStore()
const q = ref('')
const list = useResource(() => secretsApi.list({ limit: '100', ...(q.value ? { q: q.value } : {}) }))
const acting = ref<string | null>(null)
const pendingAction = reactive<{ open: boolean; id: string; action: 'revoke' | 'disable' | 'enable'; name: string }>({
  open: false,
  id: '',
  action: 'revoke',
  name: '',
})

async function refreshAll() {
  await inst.fetchReadiness()
  await list.reload()
}

function askLifecycle(row: Record<string, unknown>, action: 'revoke' | 'disable' | 'enable') {
  if (action === 'enable') {
    void executeLifecycle(String(row.id), 'enable')
    return
  }
  pendingAction.id = String(row.id)
  pendingAction.action = action
  pendingAction.name = String(row.name ?? row.provider ?? 'this key')
  pendingAction.open = true
}

async function executeLifecycle(id: string, action: 'revoke' | 'disable' | 'enable') {
  pendingAction.open = false
  acting.value = id
  const verb = action === 'revoke' ? 'Deleting / revoking payment key' : action === 'disable' ? 'Disabling payment key' : 'Enabling payment key'
  const res = await ui.runActivity(
    {
      eventName: verb,
      loadingTitle: `${verb}…`,
      loadingMessage: 'Updating key status in the school secret vault.',
      successTitle: `Payment key ${action}d`,
      successMessage: 'Vault credentials updated.',
    },
    async () => secretsApi.lifecycle(id, action),
  )
  acting.value = null
  if (res) void refreshAll()
}

void inst.fetchReadiness()
</script>

<template>
  <div>
    <PageHeader title="Secret keys" subtitle="Gateway credentials encrypted per school in the secret vault." />
    <div class="space-y-4">
      <PaymentReadinessCards :readiness="inst.readiness" />
      <UiCard title="Add a payment key" subtitle="Paste M-Pesa, Paystack, or bank keys. Values are never shown back.">
        <SecretKeyForm @saved="refreshAll" />
      </UiCard>
      <UiCard title="Stored keys" subtitle="Metadata only — plaintext stays in the vault.">
        <div class="mb-3 max-w-md">
          <SearchBar v-model="q" placeholder="Search key name or provider…" :loading="list.loading.value"
            @search="list.reload()" @clear="list.reload()" />
        </div>
        <UiTable
          :columns="[
            { key: 'name', label: 'Key name' },
            { key: 'provider', label: 'Provider' },
            { key: 'version', label: 'Version' },
            { key: 'status', label: 'Status' },
          ]"
          :rows="list.data.value ?? []"
          :loading="list.loading.value"
          :error="list.error.value"
          empty-text="No keys stored yet. Add your first gateway key above."
          @retry="refreshAll"
        >
          <template #cell-status="{ value }">
            <UiBadge :tone="value === 'ACTIVE' ? 'green' : value === 'DISABLED' ? 'amber' : 'red'">{{ value }}</UiBadge>
          </template>
          <template #actions="{ row }">
            <span class="flex justify-end gap-1">
              <UiButton variant="ghost" :disabled="acting === String(row.id)"
                @click="askLifecycle(row, row.status === 'DISABLED' ? 'enable' : 'disable')">
                {{ row.status === 'DISABLED' ? 'Enable' : 'Disable' }}
              </UiButton>
              <UiButton variant="ghost" :disabled="acting === String(row.id)" @click="askLifecycle(row, 'revoke')">Revoke</UiButton>
            </span>
          </template>
        </UiTable>
      </UiCard>
    </div>
    <ConfirmModal
      v-if="pendingAction.open"
      :title="pendingAction.action === 'revoke' ? `Revoke & delete ${pendingAction.name}?` : `Disable ${pendingAction.name}?`"
      :message="
        pendingAction.action === 'revoke'
          ? 'Revoking permanently deactivates this key in the vault and cannot be undone.'
          : 'Disabling pauses collections using this key until re-enabled.'
      "
      :confirm-label="pendingAction.action === 'revoke' ? 'Delete / Revoke' : 'Disable key'"
      :danger="pendingAction.action === 'revoke'"
      @close="pendingAction.open = false"
      @confirm="executeLifecycle(pendingAction.id, pendingAction.action)"
    />
  </div>
</template>
