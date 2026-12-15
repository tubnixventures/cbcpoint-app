<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ name: string; src?: string | null; size?: 'sm' | 'md' | 'lg' }>()

const initials = computed(() =>
  props.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?',
)

const sizeClass = computed(
  () => ({ sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-16 w-16 text-xl' })[props.size ?? 'md'],
)
</script>

<template>
  <span
    class="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 font-bold text-brand-700 ring-1 ring-brand-200"
    :class="sizeClass"
  >
    <img v-if="src" :src="src" :alt="name" class="h-full w-full object-cover" />
    <span v-else>{{ initials }}</span>
  </span>
</template>
