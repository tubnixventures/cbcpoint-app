<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { lockBodyScroll } from '@/composables/useScrollLock'

defineProps<{ title: string }>()

const emit = defineEmits<{ (e: 'close'): void }>()

let unlock: (() => void) | null = null

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  unlock = lockBodyScroll()
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKey)
  unlock?.()
  unlock = null
})
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-50 flex w-full max-w-[100vw] items-end justify-center overflow-hidden overscroll-none p-0 touch-none sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div class="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px] touch-none" @click="emit('close')" />
      <div
        class="animate-pop-in relative w-full min-w-0 max-w-full max-h-[90dvh] overflow-x-hidden overflow-y-auto overscroll-contain touch-pan-y rounded-t-2xl border border-slate-200 bg-white p-4 shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6"
      >
        <div class="mb-4 flex min-w-0 max-w-full items-start justify-between gap-3">
          <h2 class="min-w-0 flex-1 break-words text-base font-bold text-slate-900">{{ title }}</h2>
          <button class="btn-ghost -mt-1 shrink-0 p-1.5" aria-label="Close" @click="emit('close')">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div class="min-w-0 max-w-full overflow-x-hidden">
          <slot />
        </div>
        <div v-if="$slots.footer" class="mt-5 flex min-w-0 max-w-full flex-wrap justify-end gap-2">
          <slot name="footer" />
        </div>
      </div>
    </div>
  </Teleport>
</template>
