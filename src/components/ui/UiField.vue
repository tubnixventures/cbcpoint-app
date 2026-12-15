<script setup lang="ts">
defineProps<{ label: string; error?: string; hint?: string }>()
</script>

<template>
  <div>
    <span class="mb-1 block text-sm font-medium text-slate-700">{{ label }}</span>
    <slot />
    <span v-if="error" class="mt-1 block text-xs text-red-600">{{ error }}</span>
    <span v-else-if="hint" class="mt-1 block text-xs text-slate-400">{{ hint }}</span>
  </div>
</template>
