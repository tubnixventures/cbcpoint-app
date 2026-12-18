<script setup lang="ts">
import { computed, ref } from 'vue'
import { subscriptionsApi } from '@/api/modules/subscriptions'
import { useResource, cell } from '@/composables/useResource'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiAlert from '@/components/ui/UiAlert.vue'
import UiErrorState from '@/components/ui/UiErrorState.vue'

const period = ref(new Date().toISOString().slice(0, 7))
const bill = useResource(() => subscriptionsApi.billingPreview(period.value))

const statement = computed(() => (bill.data.value?.statement ?? {}) as Record<string, unknown>)
const lines = computed(() => {
  const raw = statement.value.lines
  return Array.isArray(raw) ? (raw as Record<string, unknown>[]) : []
})
</script>

<template>
  <div class="space-y-4">
    <div>
      <h1 class="text-xl font-bold sm:text-2xl">Platform bill</h1>
      <p class="mt-1 text-sm text-slate-500">Base fee + teacher seats + custom-domain email usage for the month.</p>
    </div>
    <UiCard>
      <div class="mb-3 flex max-w-xs flex-col gap-2 sm:flex-row sm:items-end">
        <UiInput label="Month" :model-value="period" type="month" @update:model-value="period = $event" />
        <UiButton variant="secondary" @click="bill.reload()">Load</UiButton>
      </div>
      <UiErrorState v-if="bill.error.value" :message="bill.error.value" @retry="bill.reload()" />
      <div v-else-if="bill.data.value">
        <UiAlert v-if="bill.data.value.estimated" tone="info">
          Live email usage is unavailable — showing base + teacher seats only.
        </UiAlert>
        <ul class="mt-2 divide-y divide-slate-100 text-sm">
          <li v-for="l in lines" :key="String(l.serviceCode)" class="flex items-center justify-between gap-2 py-2">
            <span class="min-w-0 break-words">{{ cell(l, 'label') }} <span class="text-slate-400">× {{ cell(l, 'quantity') }}</span></span>
            <span class="shrink-0 font-semibold tabular-nums">{{ cell(l, 'charge') }}</span>
          </li>
        </ul>
        <p class="mt-2 flex items-center justify-between gap-2 border-t border-slate-200 pt-2 font-bold">
          <span>Total ({{ cell(statement, 'currency') }})</span>
          <span class="shrink-0 tabular-nums">{{ cell(statement, 'total') }}</span>
        </p>
        <p class="mt-1 text-xs text-slate-400">
          {{ cell(statement, 'period') }} · {{ bill.data.value.teacherCount }} billable teachers
          (teaching staff only)
        </p>
      </div>
    </UiCard>
  </div>
</template>
