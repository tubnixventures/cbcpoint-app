<script setup lang="ts">
defineProps<{ title: string; hint?: string }>()
</script>

<template>
  <div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
    <p class="text-sm font-semibold text-slate-700">{{ title }}</p>
    <p v-if="hint" class="mx-auto mt-1 max-w-md text-sm text-slate-500">{{ hint }}</p>
    <div v-if="$slots.actions" class="mt-4 flex justify-center gap-2">
      <slot name="actions" />
    </div>
  </div>
</template>
