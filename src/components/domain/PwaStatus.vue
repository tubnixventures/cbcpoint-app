<script setup lang="ts">
import { useSyncStore } from '@/stores/sync'

const sync = useSyncStore()
</script>

<template>
  <div class="flex items-center gap-2">
    <button
      class="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition"
      :class="sync.online ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-100 text-amber-800'"
      :title="sync.online ? 'Online' : 'Offline — changes will queue'"
      @click="sync.flush()"
    >
      <span class="h-2 w-2 rounded-full" :class="sync.online ? 'bg-emerald-500' : 'bg-amber-500'" />
      {{ sync.online ? 'Online' : 'Offline' }}
    </button>
    <button v-if="sync.hasPending" @click="sync.flush()"
      class="rounded-full bg-brand-600 px-2.5 py-1 text-xs font-bold text-white"
      :title="`${sync.pending} change(s) waiting to sync. Tap to sync now.`">
      {{ sync.flushing ? 'Syncing…' : `${sync.pending} pending` }}
    </button>
  </div>
</template>
