<script setup lang="ts">
import { ref } from 'vue'
import { secretsApi } from '@/api/modules/secrets'
import { useResource } from '@/composables/useResource'
import { useInstitutionStore } from '@/stores/institution'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import SecretKeyForm from '@/components/domain/SecretKeyForm.vue'
import PaymentReadinessCards from '@/components/domain/PaymentReadinessCards.vue'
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

async function refreshAll() {
  await inst.fetchReadiness()
  await list.reload()
}

async function lifecycle(id: string, action: 'revoke' | 'disable' | 'enable') {
  acting.value = id
  try {
    await secretsApi.lifecycle(id, action)
    ui.notify('success', `Key ${action}d`)
    void refreshAll()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    acting.value = null
  }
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
          empty-text="No keys stored yet. Add your first gateway key above."
        >
          <template #cell-status="{ value }">
            <UiBadge :tone="value === 'ACTIVE' ? 'green' : value === 'DISABLED' ? 'amber' : 'red'">{{ value }}</UiBadge>
          </template>
          <template #actions="{ row }">
            <span class="flex justify-end gap-1">
              <UiButton variant="ghost" :disabled="acting === String(row.id)" @click="lifecycle(String(row.id), row.status === 'DISABLED' ? 'enable' : 'disable')">
                {{ row.status === 'DISABLED' ? 'Enable' : 'Disable' }}
              </UiButton>
              <UiButton variant="ghost" :disabled="acting === String(row.id)" @click="lifecycle(String(row.id), 'revoke')">Revoke</UiButton>
            </span>
          </template>
        </UiTable>
      </UiCard>
    </div>
  </div>
</template>
