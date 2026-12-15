<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { academicsApi } from '@/api/modules/academics'
import { subscriptionsApi, type LearnerSubscriptionStatus } from '@/api/modules/subscriptions'
import { useResource } from '@/composables/useResource'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiAlert from '@/components/ui/UiAlert.vue'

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
const form = reactive({ amount: 0, method: 'mpesa', reference: '' })
const seeded = ref(false)

const totalDue = computed(() => status.data.value?.totalDue ?? 0)
const currency = computed(() => status.data.value?.currency ?? 'KES')

async function pay() {
  if (!(form.amount > 0)) {
    ui.notify('error', 'Enter an amount greater than zero.')
    return
  }
  if (form.reference.trim().length < 3) {
    ui.notify('error', 'Enter the payment reference (e.g. M-Pesa code).')
    return
  }
  paying.value = true
  try {
    const res = await subscriptionsApi.pay(
      { studentId: studentId.value, amount: Number(form.amount), method: form.method, reference: form.reference.trim() },
      token.value ?? undefined,
    )
    const n = (res.payment.allocations as unknown[]).length
    ui.notify('success', n > 0 ? `Payment applied to ${n} month(s).` : 'Payment recorded.')
    form.reference = ''
    await status.reload()
    if (!auth.isAuthenticated && status.data.value?.canLogin) {
      ui.notify('success', 'Subscription active — you can sign in now.')
      void router.push({ name: 'login' })
    }
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    paying.value = false
  }
}

watch(totalDue, (due) => {
  if (!seeded.value && due > 0) {
    form.amount = due
    seeded.value = true
  }
})
watch(studentId, () => {
  seeded.value = false
  form.reference = ''
  void status.reload()
  void children.reload()
})
</script>

<template>
  <div class="mx-auto w-full max-w-2xl space-y-4">
    <div>
      <h1 class="text-xl font-bold sm:text-2xl">Learner subscription</h1>
      <p class="mt-1 text-sm text-slate-500">Monthly access fee. Arrears clear oldest-first. Parents pay nothing.</p>
    </div>
    <UiAlert v-if="!hasToken" tone="error">
      Sign in to view this subscription.
      <RouterLink to="/login" class="font-semibold underline">Go to sign in</RouterLink>
    </UiAlert>
    <template v-else>
      <UiCard v-if="needsChildChoice" title="Choose a child">
        <div v-if="children.loading.value" class="py-4 text-center text-sm text-slate-400">Loading…</div>
        <div v-else class="space-y-2">
          <RouterLink v-for="c in children.data.value ?? []" :key="String(c.id)"
            :to="{ name: 'subscription', query: { studentId: String(c.id) } }"
            class="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50">
            <span class="font-medium">{{ String(c.fullName ?? c.id) }}</span>
            <span class="text-brand-600">View bill →</span>
          </RouterLink>
          <p v-if="(children.data.value ?? []).length === 0" class="text-sm text-slate-400">No linked children found.</p>
        </div>
      </UiCard>
      <UiAlert v-if="status.error.value" tone="error">{{ status.error.value }}</UiAlert>
      <UiCard v-else-if="status.data.value" title="Current status">
        <div class="flex flex-wrap items-center gap-2">
          <UiBadge :tone="status.data.value.canLogin ? 'green' : 'red'">
            {{ status.data.value.canLogin ? 'Active' : 'Payment required' }}
          </UiBadge>
          <span class="text-sm text-slate-500">{{ status.data.value.currentPeriod }}</span>
        </div>
        <dl class="mt-3 grid grid-cols-3 gap-2 text-center">
          <div class="rounded-xl bg-slate-50 p-3">
            <dt class="text-xs text-slate-400">This month</dt>
            <dd class="font-bold tabular-nums">{{ status.data.value.currentDue }}</dd>
          </div>
          <div class="rounded-xl bg-slate-50 p-3">
            <dt class="text-xs text-slate-400">Arrears</dt>
            <dd class="font-bold tabular-nums">{{ status.data.value.arrearsTotal }}</dd>
          </div>
          <div class="rounded-xl bg-slate-50 p-3">
            <dt class="text-xs text-slate-400">Total ({{ currency }})</dt>
            <dd class="font-bold tabular-nums">{{ totalDue }}</dd>
          </div>
        </dl>
        <ul v-if="status.data.value.arrears.length" class="mt-3 space-y-1 text-sm">
          <li v-for="a in status.data.value.arrears" :key="a.period"
            class="flex justify-between rounded-lg bg-amber-50 px-3 py-1.5">
            <span>{{ a.period }} · {{ a.status }}</span>
            <span class="font-semibold tabular-nums">{{ a.amountDue - a.amountPaid }}</span>
          </li>
        </ul>
      </UiCard>
      <UiCard title="Make a payment">
        <div class="grid gap-3 sm:grid-cols-2">
          <UiInput label="Amount" :model-value="form.amount" type="number" required
            @update:model-value="form.amount = Number($event)" />
          <UiSelect label="Method" :model-value="form.method"
            :options="['mpesa', 'bank', 'cash', 'paystack'].map((m) => ({ value: m, label: m.toUpperCase() }))"
            @update:model-value="form.method = $event" />
        </div>
        <div class="mt-3">
          <UiInput label="Payment reference" :model-value="form.reference" placeholder="e.g. M-Pesa confirmation code"
            required @update:model-value="form.reference = $event" />
        </div>
        <UiButton variant="primary" class="mt-4 w-full" :loading="paying || status.loading.value" @click="pay">
          Pay {{ form.amount || totalDue }} {{ currency }}
        </UiButton>
      </UiCard>
    </template>
  </div>
</template>
