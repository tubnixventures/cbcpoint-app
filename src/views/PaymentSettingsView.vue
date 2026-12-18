<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { institutionsApi } from '@/api/modules/institutions'
import { useResource } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiAlert from '@/components/ui/UiAlert.vue'
import UiErrorState from '@/components/ui/UiErrorState.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'

const ui = useUiStore()
const settings = useResource(() => institutionsApi.paymentSettings())
const saving = ref(false)
const form = reactive<Record<string, unknown>>({})

function gatewaysOf(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : []
}

function toggleGateway(gateway: string, enabled: boolean) {
  const current = new Set(gatewaysOf(form.enabledGateways))
  if (enabled) current.add(gateway)
  else current.delete(gateway)
  form.enabledGateways = Array.from(current)
}

function bearerOf(gateway: 'paystack' | 'mpesa'): string {
  const bearer = form.chargeBearer as Record<string, unknown> | undefined
  return String(bearer?.[gateway] ?? 'school')
}

function setBearer(gateway: 'paystack' | 'mpesa', value: string) {
  const bearer = { ...((form.chargeBearer as Record<string, unknown> | undefined) ?? {}) }
  bearer[gateway] = value
  form.chargeBearer = bearer
}

watch(
  () => settings.data.value,
  (v) => {
    if (v) {
      Object.assign(form, v)
      if (!form.chargeBearer) form.chargeBearer = { paystack: 'school', mpesa: 'school' }
      if (form.paystackFeePercent === undefined) form.paystackFeePercent = 2.9
      if (form.paystackFeeFixed === undefined) form.paystackFeeFixed = 0
    }
  },
  { immediate: true },
)

async function save() {
  saving.value = true
  try {
    const res = await ui.runActivity(
      {
        eventName: 'Saving payment settings',
        loadingTitle: 'Saving payment settings…',
        loadingMessage: 'Updating collection gateways and fee rules.',
        successTitle: 'Payment settings saved',
        successMessage: 'Your school gateway configuration has been updated.',
      },
      async () => institutionsApi.updatePaymentSettings({ ...form }),
    )
    if (res) void settings.reload()
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <PageHeader title="Payment settings" subtitle="Public gateway configuration. Secrets live in the vault.">
      <template #actions>
        <RouterLink to="/secret-keys" class="btn-secondary">Manage secret keys</RouterLink>
      </template>
    </PageHeader>
    <UiSkeleton v-if="settings.loading.value" :lines="5" />
    <UiErrorState v-else-if="settings.error.value" :message="settings.error.value" @retry="settings.reload()" />
    <div v-else class="space-y-4">
      <UiCard title="Collection gateways" subtitle="Choose which rails parents and learners pay through. Enable one or both.">
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <input type="checkbox" class="mt-1" :checked="gatewaysOf(form.enabledGateways).includes('paystack')"
              @change="toggleGateway('paystack', ($event.target as HTMLInputElement).checked)" />
            <span>
              <strong class="block text-slate-900">Paystack</strong>
              <span class="text-slate-500">Cards, bank transfer, and mobile money via Paystack checkout.</span>
            </span>
          </label>
          <label class="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <input type="checkbox" class="mt-1" :checked="gatewaysOf(form.enabledGateways).includes('mpesa')"
              @change="toggleGateway('mpesa', ($event.target as HTMLInputElement).checked)" />
            <span>
              <strong class="block text-slate-900">M-Pesa (Daraja STK Push)</strong>
              <span class="text-slate-500">Direct STK push to the payer's phone from your shortcode.</span>
            </span>
          </label>
        </div>
        <div class="mt-4 grid gap-3 sm:grid-cols-2">
          <UiInput label="M-Pesa shortcode" :model-value="String(form.mpesaShortcode ?? '')"
            @update:model-value="form.mpesaShortcode = $event" />
          <UiSelect label="M-Pesa environment" :model-value="String(form.mpesaEnvironment ?? 'sandbox')"
            :options="[{ value: 'sandbox', label: 'Sandbox' }, { value: 'production', label: 'Production' }]"
            @update:model-value="form.mpesaEnvironment = $event" />
          <UiInput label="Paystack public key" :model-value="String(form.paystackPublicKey ?? '')"
            @update:model-value="form.paystackPublicKey = $event" />
          <UiInput label="Callback base URL" :model-value="String(form.callbackBaseUrl ?? '')"
            placeholder="https://…" @update:model-value="form.callbackBaseUrl = $event" />
        </div>
      </UiCard>

      <UiCard title="Who bears transaction charges" subtitle="Set per gateway. The school always settles the net invoiced amount.">
        <div class="grid gap-3 sm:grid-cols-2">
          <UiSelect label="Paystack charges borne by" :model-value="bearerOf('paystack')"
            :options="[
              { value: 'school', label: 'School absorbs' },
              { value: 'payer', label: 'Payer pays on top' },
            ]"
            @update:model-value="setBearer('paystack', $event)" />
          <UiSelect label="M-Pesa charges borne by" :model-value="bearerOf('mpesa')"
            :options="[
              { value: 'school', label: 'School absorbs' },
              { value: 'payer', label: 'Payer pays on top' },
            ]"
            @update:model-value="setBearer('mpesa', $event)" />
          <UiInput label="Paystack fee percent (%)" :model-value="Number(form.paystackFeePercent ?? 2.9)"
            type="number" @update:model-value="form.paystackFeePercent = Number($event)" />
          <UiInput label="Paystack fixed fee (KES)" :model-value="Number(form.paystackFeeFixed ?? 0)"
            type="number" @update:model-value="form.paystackFeeFixed = Number($event)" />
        </div>
        <UiAlert tone="info" class="mt-4">
          When the payer bears Paystack charges, the fee above is added at checkout and shown on the
          receipt. M-Pesa sender levies are always deducted from the payer's wallet by Safaricom —
          the school receives the full invoiced amount either way.
        </UiAlert>
      </UiCard>

      <UiCard title="Collection behaviour">
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" :checked="Boolean(form.allowPartialPayments)"
              @change="form.allowPartialPayments = ($event.target as HTMLInputElement).checked" />
            Allow partial payments
          </label>
          <label class="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" :checked="Boolean(form.autoAllocateOldestInvoices)"
              @change="form.autoAllocateOldestInvoices = ($event.target as HTMLInputElement).checked" />
            Auto-allocate oldest invoices
          </label>
        </div>
        <div class="mt-4">
          <UiButton variant="primary" :loading="saving" @click="save">Save settings</UiButton>
        </div>
      </UiCard>
    </div>
  </div>
</template>
