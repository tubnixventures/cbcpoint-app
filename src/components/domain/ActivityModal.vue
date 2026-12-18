<script setup lang="ts">
import { computed, onUnmounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { lockBodyScroll } from '@/composables/useScrollLock'
import { useUiStore } from '@/stores/ui'
import { useAuthStore } from '@/stores/auth'
import UiButton from '@/components/ui/UiButton.vue'

const ui = useUiStore()
const auth = useAuthStore()
const router = useRouter()
const { activity } = storeToRefs(ui)

let unlock: (() => void) | null = null

watch(
  () => activity.value.open,
  (isOpen) => {
    if (isOpen && !unlock) {
      unlock = lockBodyScroll()
    } else if (!isOpen && unlock) {
      unlock()
      unlock = null
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  unlock?.()
  unlock = null
})

const isBusy = computed(
  () =>
    activity.value.stage === 'loading' ||
    activity.value.stage === 'awaiting' ||
    activity.value.stage === 'verifying',
)

const isPaymentFlow = computed(() => {
  const e = activity.value.eventName.toLowerCase()
  return (
    activity.value.stage === 'awaiting' ||
    activity.value.stage === 'verifying' ||
    e.includes('payment')
  )
})

const paymentStep = computed(() => {
  if (activity.value.stage === 'awaiting') return 1
  if (activity.value.stage === 'verifying') return 2
  if (activity.value.stage === 'success' || activity.value.stage === 'failed') return 3
  return 0
})

async function handlePrimary() {
  const fn = activity.value.onPrimary
  ui.closeActivity()
  if (fn) await fn()
}

async function handleRetry() {
  const fn = activity.value.onRetry
  if (fn) await fn()
  else ui.closeActivity()
}

async function handleSecondary() {
  const fn = activity.value.secondaryAction?.onClick
  ui.closeActivity()
  if (fn) await fn()
}

function goToDashboard() {
  ui.closeActivity()
  void router.push(auth.isAuthenticated ? '/dashboard' : '/login')
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="activity.open"
      class="fixed inset-0 z-[70] flex w-full max-w-[100vw] items-end justify-center overflow-hidden overscroll-none p-0 touch-none sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cbc-activity-title"
    >
      <div
        class="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px] touch-none transition-opacity"
        @click="!isBusy && ui.closeActivity()"
      />
      <div
        class="animate-pop-in relative w-full min-w-0 max-w-full max-h-[90dvh] overflow-x-hidden overflow-y-auto overscroll-contain touch-pan-y rounded-t-2xl border border-slate-200 bg-white p-6 shadow-xl sm:max-w-md sm:rounded-2xl"
      >
        <div class="flex min-w-0 max-w-full flex-col items-center text-center">
          <!-- Animated State Emblem -->
          <div class="relative mb-4 flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden">
            <!-- Loading / Verifying Spinner -->
            <template v-if="activity.stage === 'loading' || activity.stage === 'verifying'">
              <div class="absolute inset-0 rounded-full bg-brand-50" />
              <svg class="relative h-10 w-10 animate-spin text-brand-600" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle class="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2.5" />
                <path
                  class="opacity-95"
                  fill="currentColor"
                  d="M4 12a8 8 0 0 1 8-8v2.75A5.25 5.25 0 0 0 6.75 12H4z"
                />
              </svg>
            </template>

            <!-- Awaiting Payment Pulsing Ring -->
            <template v-else-if="activity.stage === 'awaiting'">
              <div class="animate-pulse-halo absolute inset-0 rounded-full bg-amber-400/30" />
              <div class="relative flex h-14 w-14 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-600">
                <svg class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 7v5l3 2" />
                </svg>
              </div>
            </template>

            <!-- Success Animated Checkmark -->
            <template v-else-if="activity.stage === 'success'">
              <div class="relative flex h-14 w-14 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600">
                <svg class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                  <path class="animate-draw-check" stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </template>

            <!-- Failed Animated Alert -->
            <template v-else>
              <div class="animate-shake relative flex h-14 w-14 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600">
                <svg class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 9l-6 6m0-6l6 6" />
                </svg>
              </div>
            </template>
          </div>

          <!-- Exact Event Name -->
          <p class="max-w-full break-words font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {{ activity.eventName }}
          </p>

          <h2 id="cbc-activity-title" class="mt-1.5 max-w-full break-words text-lg font-bold text-slate-900">
            {{ activity.title }}
          </h2>
          <p class="mt-1.5 max-w-full break-words text-sm leading-6 text-slate-600 sm:max-w-sm">
            {{ activity.message }}
          </p>
          <p v-if="activity.detail" class="mt-2 max-w-full break-all font-mono text-xs text-slate-500">
            {{ activity.detail }}
          </p>

          <!-- 3-Stage Payment Tracker -->
          <ol
            v-if="isPaymentFlow"
            class="mt-5 grid w-full grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-left text-xs"
            aria-label="Payment verification progress"
          >
            <li class="flex flex-col gap-1">
              <span
                class="h-1 w-full rounded-full transition-colors"
                :class="paymentStep >= 1 ? 'bg-brand-600' : 'bg-slate-200'"
              />
              <span :class="paymentStep === 1 ? 'font-semibold text-slate-900' : 'text-slate-500'">
                1. Awaiting
              </span>
            </li>
            <li class="flex flex-col gap-1">
              <span
                class="h-1 w-full rounded-full transition-colors"
                :class="paymentStep >= 2 ? 'bg-brand-600' : 'bg-slate-200'"
              />
              <span :class="paymentStep === 2 ? 'font-semibold text-slate-900' : 'text-slate-500'">
                2. Verifying
              </span>
            </li>
            <li class="flex flex-col gap-1">
              <span
                class="h-1 w-full rounded-full transition-colors"
                :class="
                  activity.stage === 'success'
                    ? 'bg-emerald-600'
                    : activity.stage === 'failed'
                      ? 'bg-red-600'
                      : 'bg-slate-200'
                "
              />
              <span
                :class="
                  activity.stage === 'success'
                    ? 'font-semibold text-emerald-700'
                    : activity.stage === 'failed'
                      ? 'font-semibold text-red-700'
                      : 'text-slate-500'
                "
              >
                3. {{ activity.stage === 'failed' ? 'Failed' : 'Confirmed' }}
              </span>
            </li>
          </ol>
        </div>

        <!-- Actions -->
        <div
          v-if="activity.stage === 'awaiting'"
          class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center"
        >
          <UiButton variant="ghost" @click="ui.closeActivity()">Close</UiButton>
          <UiButton v-if="activity.onPrimary" variant="primary" @click="handlePrimary">
            {{ activity.primaryLabel ?? 'Verify payment now' }}
          </UiButton>
        </div>

        <div
          v-else-if="activity.stage === 'success'"
          class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center"
        >
          <UiButton v-if="activity.showDashboardOnSuccess" variant="ghost" @click="goToDashboard">
            Go to dashboard
          </UiButton>
          <UiButton variant="primary" @click="handlePrimary">
            {{ activity.primaryLabel ?? 'Done' }}
          </UiButton>
        </div>

        <div
          v-else-if="activity.stage === 'failed'"
          class="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center"
        >
          <UiButton v-if="activity.onRetry" variant="primary" @click="handleRetry">
            {{ activity.retryLabel ?? 'Try again' }}
          </UiButton>
          <UiButton v-if="activity.secondaryAction" variant="secondary" @click="handleSecondary">
            {{ activity.secondaryAction.label }}
          </UiButton>
          <UiButton v-if="activity.showDashboardOnFail !== false" variant="ghost" @click="goToDashboard">
            Go to dashboard
          </UiButton>
        </div>
      </div>
    </div>
  </Teleport>
</template>
