<script setup lang="ts">
defineProps<{ tabs: Array<{ id: string; label: string }>; modelValue: string }>()

const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()
</script>

<template>
  <div class="flex max-w-full min-w-0 gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1" role="tablist">
    <button
      v-for="t in tabs"
      :key="t.id"
      role="tab"
      :aria-selected="modelValue === t.id"
      class="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition"
      :class="modelValue === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'"
      @click="emit('update:modelValue', t.id)"
    >
      {{ t.label }}
    </button>
  </div>
</template>
