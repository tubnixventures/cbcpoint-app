<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { academicsApi } from '@/api/modules/academics'
import { subscriptionsApi, type LearnerSubscriptionStatus } from '@/api/modules/subscriptions'
import { useResource } from '@/composables/useResource'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiAlert from '@/components/ui/UiAlert.vue'
import UiErrorState from '@/components/ui/UiErrorState.vue'

const PENDING_STUDENT_KEY = 'cbcpoint.subStudent'
const PENDING_AMOUNT_KEY = 'cbcpoint.subAmount'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const ui = useUiStore()

const studentId = computed(() => (route.query.studentId as string | undefined) ?? undefined)
const token = computed(() => (auth.isAuthenticated ? undefined : auth.billingToken) ?? undefined)
const hasToken = computed(() => auth.isAuthenticated || Boolean(auth.billingToken))

const needsChildChoice = computed(
  () => auth.isAuthenticated && auth.portal === 'parent' && !studentId.value,
)
const status = useResource<LearnerSubscriptionStatus | null>(async () => {
  if (!hasToken.value || needsChildChoice.value) return null
  return subscriptionsApi.mine(studentId.value, token.value ?? undefined)
})
const children = useResource<Record<string, unknown>[]>(async () => {
  if (!needsChildChoice.value) return []
  return academicsApi.students()
})

const paying = ref(false)
const finalizing = ref(false)
const form = reactive({ amount: 0 })
const seeded = ref(false)

const totalDue = computed(() => status.data.value?.totalDue ?? 0)
const currency = computed(() => status.data.value?.currency ?? 'KES')

/** Step 1: start a Paystack checkout, then hand the payer to Paystack. */
async function startPaystackCheckout() {
  const amount = Number(form.amount || totalDue.value)
  if (!(amount > 0)) {
    ui.notify('error', 'Enter an amount greater than zero.')
    return
  }
  if (amount - totalDue.value > 0.01) {
    ui.notify('error', 'Amount exceeds the outstanding balance.')
    return
  }
  paying.value = true
  ui.startActivity({
    stage: 'loading',
    eventName: 'Initiating payment',
    title: 'Initiating subscription payment…',
    message: `Preparing Paystack checkout for ${amount} ${currency.value}.`,
  })
  try {
    if (studentId.value) sessionStorage.setItem(PENDING_STUDENT_KEY, studentId.value)
    else sessionStorage.removeItem(PENDING_STUDENT_KEY)
    sessionStorage.setItem(PENDING_AMOUNT_KEY, String(amount))
    const init = await subscriptionsApi.initializePaystack(
      { studentId: studentId.value, amount },
      token.value ?? undefined,
    )
    if (!init.authorizationUrl) {
      ui.failActivity({
        eventName: 'Initiating payment',
        title: 'Checkout unavailable',
        message: 'Paystack checkout is not available right now.',
        onRetry: () => {
          void startPaystackCheckout()
        },
      })
      return
    }
    ui.startActivity({
      stage: 'awaiting',
      eventName: 'Awaiting payment',
      title: 'Redirecting to Paystack…',
      message: 'Complete your payment securely on Paystack. You will return here for verification.',
    })
    window.location.href = init.authorizationUrl
  } catch (err) {
    ui.failActivity({
      eventName: 'Initiating payment',
      title: 'Payment initiation failed',
      message: (err as Error).message,
      onRetry: () => {
        void startPaystackCheckout()
      },
    })
  } finally {
    paying.value = false
  }
}

/** Step 2: Paystack redirected back — verify the reference and credit the ledger. */
async function finalizePaystackReturn(reference: string) {
  finalizing.value = true
  ui.startActivity({
    stage: 'verifying',
    eventName: 'Verifying payment',
    title: 'Verifying subscription payment…',
    message: 'Confirming your Paystack transaction and crediting the subscription ledger.',
    detail: `Ref: ${reference}`,
  })
  try {
    await status.reload()
    const pendingStudent = sessionStorage.getItem(PENDING_STUDENT_KEY) ?? undefined
    const pendingAmount = Number(sessionStorage.getItem(PENDING_AMOUNT_KEY) ?? totalDue.value)
    const amount = pendingAmount > 0 ? pendingAmount : totalDue.value
    const res = await subscriptionsApi.pay(
      {
        studentId: studentId.value ?? pendingStudent,
        amount,
        method: 'paystack',
        reference,
      },
      token.value ?? undefined,
    )
    sessionStorage.removeItem(PENDING_STUDENT_KEY)
    sessionStorage.removeItem(PENDING_AMOUNT_KEY)
    const n = (res.payment.allocations as unknown[]).length
    await status.reload()
    ui.succeedActivity({
      eventName: 'Verifying payment',
      title: 'Payment successful',
      message: n > 0 ? `Payment verified and applied to ${n} month(s).` : 'Subscription payment verified and recorded.',
      detail: `Ref: ${reference}`,
      primaryLabel: !auth.isAuthenticated && status.data.value?.canLogin ? 'Sign in now' : 'Done',
      showDashboardOnSuccess: auth.isAuthenticated,
      onPrimary: () => {
        if (!auth.isAuthenticated && status.data.value?.canLogin) {
          void router.push({ name: 'login' })
        }
      },
    })
  } catch (err) {
    ui.failActivity({
      eventName: 'Verifying payment',
      title: 'Payment verification failed',
      message: (err as Error).message,
      detail: `Ref: ${reference}`,
      onRetry: () => {
        void finalizePaystackReturn(reference)
      },
    })
  } finally {
    finalizing.value = false
    void router.replace({ name: 'subscription', query: studentId.value ? { studentId: studentId.value } : {} })
  }
}

onMounted(() => {
  const reference = (route.query.reference as string | undefined) ?? (route.query.trxref as string | undefined)
  if (reference && hasToken.value) {
    void finalizePaystackReturn(reference)
  }
})

watch(totalDue, (due) => {
  if (!seeded.value && due > 0) {
    form.amount = due
    seeded.value = true
  }
})
watch(studentId, () => {
  seeded.value = false
  void status.reload()
  void children.reload()
})
</script>

<template>
  <div class="mx-auto w-full max-w-2xl space-y-4">
    <div>
      <h1 class="text-xl font-bold sm:text-2xl">Learner subscription</h1>
      <p class="mt-1 text-sm text-slate-500">Monthly access fee, collected securely via Paystack. Arrears clear oldest-first.</p>
    </div>
    <UiAlert v-if="!hasToken" tone="error">
      Sign in to view this subscription.
      <RouterLink to="/login" class="font-semibold underline">Go to sign in</RouterLink>
    </UiAlert>
    <template v-else>
      <UiCard v-if="needsChildChoice" title="Choose a child">
        <div v-if="children.loading.value" class="py-4 text-center text-sm text-slate-400">Loading…</div>
        <UiErrorState v-else-if="children.error.value" :message="children.error.value" @retry="children.reload()" />
        <div v-else class="space-y-2">
          <RouterLink v-for="c in children.data.value ?? []" :key="String(c.id)"
            :to="{ name: 'subscription', query: { studentId: String(c.id) } }"
            class="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50">
            <span class="min-w-0 truncate font-medium">{{ String(c.fullName ?? c.id) }}</span>
            <span class="shrink-0 text-brand-600">View bill →</span>
          </RouterLink>
          <p v-if="(children.data.value ?? []).length === 0" class="text-sm text-slate-400">No linked children found.</p>
        </div>
      </UiCard>
      <UiErrorState v-if="status.error.value" :message="status.error.value" @retry="status.reload()" />
      <UiCard v-else-if="status.data.value" title="Current status">
        <div class="flex flex-wrap items-center gap-3">
          <UiBadge :tone="status.data.value.canLogin ? 'green' : 'red'">
            {{ status.data.value.canLogin ? 'Active' : 'Payment required' }}
          </UiBadge>
          <span class="font-mono text-xs text-slate-500">{{ status.data.value.currentPeriod }}</span>
        </div>
        <dl class="mt-3 grid grid-cols-3 gap-2 text-center">
          <div class="min-w-0 rounded-xl bg-slate-50 p-2 sm:p-3">
            <dt class="break-words text-xs text-slate-400">This month</dt>
            <dd class="truncate font-bold tabular-nums">{{ status.data.value.currentDue }}</dd>
          </div>
          <div class="min-w-0 rounded-xl bg-slate-50 p-2 sm:p-3">
            <dt class="break-words text-xs text-slate-400">Arrears</dt>
            <dd class="truncate font-bold tabular-nums">{{ status.data.value.arrearsTotal }}</dd>
          </div>
          <div class="min-w-0 rounded-xl bg-slate-50 p-2 sm:p-3">
            <dt class="break-words text-xs text-slate-400">Total ({{ currency }})</dt>
            <dd class="truncate font-bold tabular-nums">{{ totalDue }}</dd>
          </div>
        </dl>
        <ul v-if="status.data.value.arrears.length" class="mt-3 space-y-1 text-sm">
          <li v-for="a in status.data.value.arrears" :key="a.period"
            class="flex items-center justify-between gap-2 rounded-lg bg-amber-50 px-3 py-1.5">
            <span class="min-w-0 truncate">{{ a.period }} · {{ a.status }}</span>
            <span class="shrink-0 font-semibold tabular-nums">{{ a.amountDue - a.amountPaid }}</span>
          </li>
        </ul>
      </UiCard>
      <UiCard title="Make a payment">
        <UiAlert v-if="finalizing" tone="info" class="mb-3">Confirming your Paystack payment…</UiAlert>
        <div class="grid gap-3 sm:grid-cols-2">
          <UiInput label="Amount" :model-value="form.amount" type="number" required
            @update:model-value="form.amount = Number($event)" />
          <div class="flex items-end pb-1 text-sm text-slate-500">
            <span>Paid via <strong class="text-slate-700">Paystack</strong> (card, bank, or mobile money).</span>
          </div>
        </div>
        <UiButton variant="primary" class="mt-4 w-full" :loading="paying || finalizing || status.loading.value"
          @click="startPaystackCheckout">
          Pay {{ form.amount || totalDue }} {{ currency }} with Paystack
        </UiButton>
        <p class="mt-3 text-xs leading-5 text-slate-400">
          You will be redirected to Paystack to complete payment, then returned here automatically.
          Your subscription is credited only after Paystack confirms the payment.
        </p>
      </UiCard>
    </template>
  </div>
</template>
