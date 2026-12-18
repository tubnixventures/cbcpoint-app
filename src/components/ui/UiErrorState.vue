<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import UiButton from '@/components/ui/UiButton.vue'

withDefaults(
  defineProps<{
    title?: string
    message: string
    retryLabel?: string
  }>(),
  {
    title: 'Unable to load this section',
    retryLabel: 'Try again',
  },
)

const emit = defineEmits<{ (e: 'retry'): void }>()
const router = useRouter()
const auth = useAuthStore()

function goToDashboard() {
  void router.push(auth.isAuthenticated ? '/dashboard' : '/login')
}
</script>

<template>
  <div
    class="animate-pop-in rounded-xl border border-red-200/90 bg-white px-6 py-8 text-center shadow-xs"
    role="alert"
  >
    <div class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600">
      <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M12 9v3.75m9.303 3.376c-.866 1.5-2.217 3.374-4.053 3.374H6.75c-1.836 0-3.187-1.874-4.053-3.374a2.25 2.25 0 0 1 0-2.252l5.25-9.094a2.25 2.25 0 0 1 3.9 0l5.25 9.094a2.25 2.25 0 0 1 0 2.252ZM12 15.75h.007v.008H12v-.008Z"
        />
      </svg>
    </div>
    <h3 class="text-base font-semibold text-slate-900">{{ title }}</h3>
    <p class="mx-auto mt-1 max-w-md break-words text-sm text-slate-600">{{ message }}</p>
    <div class="mt-5 flex flex-wrap justify-center gap-2">
      <UiButton variant="primary" @click="emit('retry')">{{ retryLabel }}</UiButton>
      <UiButton variant="secondary" @click="goToDashboard">Go to dashboard</UiButton>
    </div>
  </div>
</template>
