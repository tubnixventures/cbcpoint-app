<script setup lang="ts">
import type { GatewayReadiness } from '@/api/modules/secrets'
import UiCard from '@/components/ui/UiCard.vue'
import UiBadge from '@/components/ui/UiBadge.vue'

defineProps<{ readiness: GatewayReadiness[]; loading?: boolean }>()

const titles: Record<string, string> = { mpesa: 'M-Pesa', paystack: 'Paystack', bank: 'Bank / PesaLink' }
</script>

<template>
  <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
    <UiCard v-for="r in readiness" :key="r.gateway" :title="titles[r.gateway] ?? r.gateway">
      <div class="flex items-center gap-2">
        <UiBadge :tone="r.ready ? 'green' : 'amber'">{{ r.ready ? 'Ready' : 'Keys missing' }}</UiBadge>
        <span class="text-xs text-slate-400">via {{ r.source }}</span>
      </div>
      <p v-if="r.missingSecretTypes.length" class="mt-2 text-xs text-slate-500">
        Missing: {{ r.missingSecretTypes.join(', ') }}
      </p>
      <p v-else class="mt-2 text-xs text-slate-500">All required keys are stored.</p>
    </UiCard>
    <p v-if="!loading && readiness.length === 0" class="text-sm text-slate-400 sm:col-span-3">
      Vault readiness is unavailable. Keys fall back to server configuration.
    </p>
  </div>
</template>
