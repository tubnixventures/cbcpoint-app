<script setup lang="ts">
import { reactive, ref } from 'vue'
import { financeApi } from '@/api/modules/finance'
import { useResource } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiAlert from '@/components/ui/UiAlert.vue'

const ui = useUiStore()
const providers = useResource(() => financeApi.providers())
const showMpesa = ref(false)
const verifying = ref(false)
const verifyRef = ref('')
const verifyResult = ref<string | null>(null)
const busy = ref(false)
const mpesa = reactive({ studentId: '', amount: 0, phoneNumber: '' })

async function initiateMpesa() {
  if (!mpesa.studentId || !(mpesa.amount > 0) || mpesa.phoneNumber.length < 9) {
    ui.notify('error', 'Enter student, amount, and a valid phone number.')
    return
  }
  busy.value = true
  try {
    await financeApi.initiateMpesa({ ...mpesa, amount: Number(mpesa.amount), currency: 'KES' })
    ui.notify('success', 'STK push sent to the phone')
    showMpesa.value = false
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    busy.value = false
  }
}

async function verify() {
  if (!verifyRef.value.trim()) return
  verifying.value = true
  verifyResult.value = null
  try {
    const res = (await financeApi.verifyMpesa(verifyRef.value.trim())) as Record<string, unknown>
    verifyResult.value = `Status: ${String(res.status)}`
  } catch (err) {
    verifyResult.value = (err as Error).message
  } finally {
    verifying.value = false
  }
}
</script>

<template>
  <div>
    <PageHeader title="Payments" subtitle="M-Pesa STK push, verification, and gateway status.">
      <template #actions>
        <UiButton variant="primary" @click="showMpesa = true">Send STK push</UiButton>
      </template>
    </PageHeader>
    <div class="grid gap-4 lg:grid-cols-2">
      <UiCard title="Gateways">
        <UiTable :columns="[{ key: 'name', label: 'Gateway' }, { key: 'liveCredentialsConfigured', label: 'Configured' }, { key: 'credentialSource', label: 'Source' }]"
          :rows="providers.data.value ?? []" :loading="providers.loading.value" empty-text="No gateways found.">
          <template #cell-liveCredentialsConfigured="{ value }">
            <UiBadge :tone="String(value) === 'true' ? 'green' : 'amber'">{{ String(value) === 'true' ? 'Yes' : 'No' }}</UiBadge>
          </template>
        </UiTable>
      </UiCard>
      <UiCard title="Verify M-Pesa payment" subtitle="Check a CheckoutRequestID or reference.">
        <div class="flex flex-col gap-2 sm:flex-row">
          <UiInput label="Reference" :model-value="verifyRef" placeholder="ws_CO_…" @update:model-value="verifyRef = $event" />
          <div class="flex items-end"><UiButton variant="secondary" :loading="verifying" @click="verify">Verify</UiButton></div>
        </div>
        <UiAlert v-if="verifyResult" tone="info" class="mt-3">{{ verifyResult }}</UiAlert>
      </UiCard>
    </div>
    <UiModal v-if="showMpesa" title="M-Pesa STK push" @close="showMpesa = false">
      <div class="grid gap-3">
        <UiInput label="Student ID" :model-value="mpesa.studentId" required @update:model-value="mpesa.studentId = $event" />
        <UiInput label="Amount (KES)" :model-value="mpesa.amount" type="number" required @update:model-value="mpesa.amount = Number($event)" />
        <UiInput label="Phone number" :model-value="mpesa.phoneNumber" placeholder="2547XXXXXXXX" required
          @update:model-value="mpesa.phoneNumber = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showMpesa = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="busy" @click="initiateMpesa">Send push</UiButton>
      </template>
    </UiModal>
  </div>
</template>
