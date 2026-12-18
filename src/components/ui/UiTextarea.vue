<script setup lang="ts">
defineProps<{
  label?: string
  modelValue: string
  rows?: number
  placeholder?: string
  error?: string
}>()

const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()
</script>

<template>
  <label class="block w-full min-w-0 max-w-full">
    <span v-if="label" class="mb-1 block text-sm font-medium text-slate-700">{{ label }}</span>
    <textarea
      :rows="rows ?? 3"
      :value="modelValue"
      :placeholder="placeholder"
      class="input min-h-[88px]"
      :class="error && 'border-red-400 focus:border-red-500 focus:ring-red-100'"
      @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
    />
    <span v-if="error" class="mt-1 block text-xs text-red-600">{{ error }}</span>
  </label>
</template>
