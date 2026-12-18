<script setup lang="ts">
const props = defineProps<{ steps: string[]; current: number }>()

function state(i: number): 'done' | 'now' | 'todo' {
  if (i < props.current) return 'done'
  if (i === props.current) return 'now'
  return 'todo'
}
</script>

<template>
  <ol class="scroll-x-strip flex max-w-full min-w-0 items-center gap-1 overflow-x-auto pb-1 sm:gap-2" aria-label="Progress steps">
    <li v-for="(s, i) in steps" :key="s" class="flex min-w-0 flex-1 items-center gap-1 sm:gap-2">
      <span
        class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
        :class="{
          'bg-emerald-500 text-white': state(i) === 'done',
          'bg-brand-600 text-white ring-4 ring-brand-100': state(i) === 'now',
          'bg-slate-200 text-slate-500': state(i) === 'todo',
        }"
      >
        {{ state(i) === 'done' ? '✓' : i + 1 }}
      </span>
      <span class="truncate text-xs font-medium sm:text-sm" :class="state(i) === 'todo' ? 'text-slate-400' : 'text-slate-700'">
        {{ s }}
      </span>
      <span v-if="i < steps.length - 1" class="mx-1 h-px min-w-3 flex-1 bg-slate-200 sm:min-w-6" />
    </li>
  </ol>
</template>
