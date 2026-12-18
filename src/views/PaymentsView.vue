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
import UiSelect from '@/components/ui/UiSelect.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiAlert from '@/components/ui/UiAlert.vue'

const ui = useUiStore()
const providers = useResource(() => financeApi.providers())
const showMpesa = ref(false)
const showPaystack = ref(false)
const showManual = ref(false)
const verifying = ref(false)
const verifyRef = ref('')
const verifyMethod = ref('mpesa')
const verifyResult = ref<string | null>(null)
const busy = ref(false)
const mpesa = reactive({ studentId: '', amount: 0, phoneNumber: '' })
const paystack = reactive({ studentId: '', amount: 0, reason: '', customerEmail: '' })
const paystackResult = ref<Record<string, unknown> | null>(null)
const manual = reactive({
  studentId: '',
  amount: 0,
  paymentMethod: 'cash',
  referenceNumber: '',
  paymentInstitutionName: '',
  reason: '',
})

function chargeNote(res: Record<string, unknown>): string | null {
  const charge = res.charge as Record<string, unknown> | undefined
  return typeof charge?.note === 'string' ? charge.note : null
}

function extractRef(res: Record<string, unknown>): string {
  const gateway = res.gateway as Record<string, unknown> | undefined
  return String(
    res.checkoutRequestId ??
      res.reference ??
      res.transactionReference ??
      gateway?.checkoutRequestId ??
      gateway?.reference ??
      '',
  )
}

async function verifyPaymentLifecycle(method: 'mpesa' | 'paystack', reference: string) {
  const runCheck = async () => {
    ui.startActivity({
      stage: 'verifying',
      eventName: 'Verifying payment',
      title: 'Verifying payment…',
      message: `Confirming ${method.toUpperCase()} transaction status with the payment gateway.`,
      detail: reference ? `Ref: ${reference}` : undefined,
    })
    try {
      const res =
        method === 'paystack'
          ? ((await financeApi.verifyPaystack(reference)) as Record<string, unknown>)
          : ((await financeApi.verifyMpesa(reference)) as Record<string, unknown>)
      const status = String(res.status ?? 'unknown').toLowerCase()
      verifyResult.value = `Status: ${String(res.status)}`
      if (['successful', 'success', 'paid', 'completed'].includes(status)) {
        ui.succeedActivity({
          eventName: 'Verifying payment',
          title: 'Payment successful',
          message: `The ${method.toUpperCase()} payment has been verified and credited.`,
          detail: reference ? `Ref: ${reference}` : undefined,
          showDashboardOnSuccess: true,
        })
      } else if (['pending', 'processing', 'awaiting'].includes(status)) {
        ui.startActivity({
          stage: 'awaiting',
          eventName: 'Awaiting payment',
          title: 'Still awaiting payment confirmation',
          message: 'The customer has not completed payment yet. Check again in a few moments.',
          detail: reference ? `Ref: ${reference}` : undefined,
          primaryLabel: 'Verify payment now',
          onPrimary: () => verifyPaymentLifecycle(method, reference),
        })
      } else {
        ui.failActivity({
          eventName: 'Verifying payment',
          title: 'Payment failed',
          message: String(res.failureReason ?? res.message ?? `Gateway returned status "${String(res.status)}".`),
          detail: reference ? `Ref: ${reference}` : undefined,
          onRetry: runCheck,
        })
      }
    } catch (err) {
      ui.failActivity({
        eventName: 'Verifying payment',
        title: 'Payment verification failed',
        message: (err as Error).message,
        detail: reference ? `Ref: ${reference}` : undefined,
        onRetry: runCheck,
      })
    }
  }
  await runCheck()
}

async function initiateMpesa() {
  if (!mpesa.studentId || !(mpesa.amount > 0) || mpesa.phoneNumber.length < 9) {
    ui.notify('error', 'Enter student, amount, and a valid phone number.')
    return
  }
  busy.value = true
  ui.startActivity({
    stage: 'loading',
    eventName: 'Initiating payment',
    title: 'Initiating M-Pesa payment…',
    message: `Sending KES ${mpesa.amount} STK push to ${mpesa.phoneNumber}.`,
  })
  try {
    const res = (await financeApi.initiateMpesa({
      ...mpesa,
      amount: Number(mpesa.amount),
      currency: 'KES',
      reason: 'School fees collection',
    })) as Record<string, unknown>
    showMpesa.value = false
    const refId = extractRef(res)
    if (refId) verifyRef.value = refId
    const note = chargeNote(res)
    ui.startActivity({
      stage: 'awaiting',
      eventName: 'Awaiting payment',
      title: 'Awaiting M-Pesa confirmation',
      message: note
        ? `STK push sent to ${mpesa.phoneNumber}. ${note}`
        : `STK push sent to ${mpesa.phoneNumber}. Ask the payer to enter their M-Pesa PIN.`,
      detail: refId ? `Checkout ID: ${refId}` : undefined,
      primaryLabel: refId ? 'Verify payment now' : 'Done',
      onPrimary: () => {
        if (refId) void verifyPaymentLifecycle('mpesa', refId)
        else ui.closeActivity()
      },
    })
  } catch (err) {
    ui.failActivity({
      eventName: 'Initiating payment',
      title: 'Could not initiate M-Pesa payment',
      message: (err as Error).message,
      onRetry: () => {
        void initiateMpesa()
      },
    })
  } finally {
    busy.value = false
  }
}

async function initiatePaystack() {
  if (!paystack.studentId || !(paystack.amount > 0) || paystack.reason.trim().length < 3) {
    ui.notify('error', 'Enter student, amount, and a reason (min 3 characters).')
    return
  }
  busy.value = true
  paystackResult.value = null
  ui.startActivity({
    stage: 'loading',
    eventName: 'Initiating payment',
    title: 'Initiating Paystack checkout…',
    message: `Preparing KES ${paystack.amount} payment link.`,
  })
  try {
    const res = (await financeApi.initiatePaystack({
      studentId: paystack.studentId,
      amount: Number(paystack.amount),
      currency: 'KES',
      reason: paystack.reason.trim(),
      ...(paystack.customerEmail.trim() ? { customerEmail: paystack.customerEmail.trim() } : {}),
    })) as Record<string, unknown>
    paystackResult.value = res
    const refId = extractRef(res)
    if (refId) verifyRef.value = refId
    verifyMethod.value = 'paystack'
    ui.startActivity({
      stage: 'awaiting',
      eventName: 'Awaiting payment',
      title: 'Awaiting Paystack payment',
      message: 'Checkout link created. Once the payer completes checkout, verify payment status.',
      detail: refId ? `Reference: ${refId}` : undefined,
      primaryLabel: refId ? 'Verify payment now' : 'View checkout link',
      onPrimary: () => {
        if (refId) void verifyPaymentLifecycle('paystack', refId)
        else ui.closeActivity()
      },
    })
  } catch (err) {
    ui.failActivity({
      eventName: 'Initiating payment',
      title: 'Could not initiate Paystack payment',
      message: (err as Error).message,
      onRetry: () => {
        void initiatePaystack()
      },
    })
  } finally {
    busy.value = false
  }
}

async function recordManual() {
  if (!manual.studentId || !(manual.amount > 0) || manual.reason.trim().length < 5) {
    ui.notify('error', 'Enter student, amount, and a reason (min 5 characters).')
    return
  }
  if (manual.paymentMethod !== 'cash' && manual.referenceNumber.trim().length < 3) {
    ui.notify('error', 'A reference is required for non-cash payments.')
    return
  }
  busy.value = true
  const res = await ui.runActivity(
    {
      eventName: 'Recording manual payment',
      loadingTitle: 'Recording payment…',
      loadingMessage: `Logging KES ${manual.amount} (${manual.paymentMethod.toUpperCase()}) entry.`,
      successTitle: 'Manual payment recorded',
      successMessage: 'The payment entry has been saved to the finance ledger.',
      showDashboardOnSuccess: true,
    },
    async () =>
      financeApi.recordManual({
        studentId: manual.studentId,
        amount: Number(manual.amount),
        currency: 'KES',
        paymentMethod: manual.paymentMethod,
        ...(manual.referenceNumber.trim() ? { referenceNumber: manual.referenceNumber.trim() } : {}),
        ...(manual.paymentInstitutionName.trim()
          ? { paymentInstitutionName: manual.paymentInstitutionName.trim() }
          : {}),
        reason: manual.reason.trim(),
      }),
  )
  busy.value = false
  if (res) showManual.value = false
}

async function verify() {
  if (!verifyRef.value.trim()) return
  verifying.value = true
  verifyResult.value = null
  try {
    await verifyPaymentLifecycle(verifyMethod.value === 'paystack' ? 'paystack' : 'mpesa', verifyRef.value.trim())
  } finally {
    verifying.value = false
  }
}

function paystackCheckoutUrl(): string | null {
  const gateway = paystackResult.value?.gateway as Record<string, unknown> | undefined
  const url = gateway?.authorizationUrl
  return typeof url === 'string' ? url : null
}

function paystackCharge(): Record<string, unknown> | null {
  const charge = paystackResult.value?.charge as Record<string, unknown> | undefined
  return charge ?? null
}
</script>

<template>
  <div>
    <PageHeader title="Payments" subtitle="M-Pesa STK push, Paystack checkout, manual records, and verification.">
      <template #actions>
        <div class="flex flex-wrap gap-2">
          <UiButton variant="secondary" @click="showManual = true">Record manual</UiButton>
          <UiButton variant="secondary" @click="showPaystack = true">Collect via Paystack</UiButton>
          <UiButton variant="primary" @click="showMpesa = true">Send STK push</UiButton>
        </div>
      </template>
    </PageHeader>
    <div class="grid gap-4 lg:grid-cols-2">
      <UiCard title="Gateways">
        <UiTable
          :columns="[{ key: 'name', label: 'Gateway' }, { key: 'liveCredentialsConfigured', label: 'Configured' }, { key: 'credentialSource', label: 'Source' }]"
          :rows="providers.data.value ?? []"
          :loading="providers.loading.value"
          :error="providers.error.value"
          empty-text="No gateways found."
          @retry="providers.reload()"
        >
          <template #cell-liveCredentialsConfigured="{ value }">
            <UiBadge :tone="String(value) === 'true' ? 'green' : 'amber'">{{ String(value) === 'true' ? 'Configured' : 'Pending' }}</UiBadge>
          </template>
        </UiTable>
      </UiCard>
      <UiCard title="Verify payment" subtitle="Check a CheckoutRequestID or Paystack reference.">
        <div class="grid gap-2 sm:grid-cols-[minmax(0,1fr)_140px]">
          <UiInput label="Reference" :model-value="verifyRef" placeholder="ws_CO_… or CBC-PAYSTACK-…"
            @update:model-value="verifyRef = $event" />
          <UiSelect label="Gateway" :model-value="verifyMethod"
            :options="[{ value: 'mpesa', label: 'M-Pesa' }, { value: 'paystack', label: 'Paystack' }]"
            @update:model-value="verifyMethod = $event" />
        </div>
        <div class="mt-3"><UiButton variant="secondary" :loading="verifying" @click="verify">Verify payment</UiButton></div>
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

    <UiModal v-if="showPaystack" title="Collect via Paystack" @close="showPaystack = false; paystackResult = null">
      <div class="grid gap-3">
        <UiInput label="Student ID" :model-value="paystack.studentId" required @update:model-value="paystack.studentId = $event" />
        <UiInput label="Amount (KES)" :model-value="paystack.amount" type="number" required @update:model-value="paystack.amount = Number($event)" />
        <UiInput label="Reason" :model-value="paystack.reason" required @update:model-value="paystack.reason = $event" />
        <UiInput label="Payer email (optional)" :model-value="paystack.customerEmail" type="email"
          @update:model-value="paystack.customerEmail = $event" />
      </div>
      <UiAlert v-if="paystackResult" tone="info" class="mt-3">
        <span class="block font-semibold">Checkout ready</span>
        <span v-if="paystackCharge()" class="mt-1 block">
          Invoice {{ String(paystackCharge()?.invoiceAmount) }} · Fee {{ String(paystackCharge()?.feeAmount) }} ·
          Payer charged {{ String(paystackCharge()?.chargeAmount) }}.
        </span>
        <a v-if="paystackCheckoutUrl()" :href="paystackCheckoutUrl()!" target="_blank" rel="noopener"
          class="mt-1 block break-all font-semibold underline">Open Paystack checkout →</a>
      </UiAlert>
      <template #footer>
        <UiButton variant="ghost" @click="showPaystack = false; paystackResult = null">Close</UiButton>
        <UiButton variant="primary" :loading="busy" @click="initiatePaystack">Create checkout</UiButton>
      </template>
    </UiModal>

    <UiModal v-if="showManual" title="Record manual payment" @close="showManual = false">
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Student ID" :model-value="manual.studentId" required @update:model-value="manual.studentId = $event" />
        <UiInput label="Amount (KES)" :model-value="manual.amount" type="number" required @update:model-value="manual.amount = Number($event)" />
        <UiSelect label="Method" :model-value="manual.paymentMethod"
          :options="['cash', 'bank', 'sacco', 'mpesa', 'other'].map((m) => ({ value: m, label: m.toUpperCase() }))"
          @update:model-value="manual.paymentMethod = $event" />
        <UiInput label="Reference" :model-value="manual.referenceNumber" @update:model-value="manual.referenceNumber = $event" />
        <UiInput label="Bank / SACCO name" :model-value="manual.paymentInstitutionName"
          @update:model-value="manual.paymentInstitutionName = $event" />
        <UiInput label="Reason" :model-value="manual.reason" required @update:model-value="manual.reason = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showManual = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="busy" @click="recordManual">Record payment</UiButton>
      </template>
    </UiModal>
  </div>
</template>
