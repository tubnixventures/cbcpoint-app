<script setup lang="ts">
defineProps<{ label: string; value: string | number; hint?: string; to?: string }>()
</script>

<template>
  <component :is="to ? 'RouterLink' : 'div'" :to="to" class="card block min-w-0 transition hover:shadow">
    <p class="truncate text-xs font-semibold uppercase tracking-wide text-slate-400">{{ label }}</p>
    <p class="mt-1 truncate text-2xl font-bold text-slate-900">{{ value }}</p>
    <p v-if="hint" class="mt-1 truncate text-xs text-slate-500">{{ hint }}</p>
  </component>
</template>
