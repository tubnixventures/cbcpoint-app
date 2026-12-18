<script setup lang="ts">
import UiButton from '@/components/ui/UiButton.vue'

withDefaults(
  defineProps<{
    modelValue: string
    placeholder?: string
    loading?: boolean
  }>(),
  {
    placeholder: 'Search…',
    loading: false,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', v: string): void
  (e: 'search'): void
  (e: 'clear'): void
}>()

function onClear() {
  emit('update:modelValue', '')
  emit('clear')
}
</script>

<template>
  <form class="flex w-full min-w-0 max-w-full flex-wrap items-center gap-2" @submit.prevent="emit('search')">
    <input
      type="search"
      :value="modelValue"
      :placeholder="placeholder"
      aria-label="Search"
      class="input min-w-0 basis-36 flex-1"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
    <UiButton type="submit" variant="secondary" :loading="loading">Search</UiButton>
    <UiButton v-if="modelValue" type="button" variant="ghost" @click="onClear">Clear</UiButton>
  </form>
</template>
