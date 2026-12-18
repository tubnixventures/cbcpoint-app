<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import UiButton from '@/components/ui/UiButton.vue'

const router = useRouter()
const auth = useAuthStore()

function tryAgain() {
  if (window.history.length > 1) router.back()
  else window.location.reload()
}

function goDashboard() {
  void router.push(auth.isAuthenticated ? '/dashboard' : '/login')
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center px-4">
    <div class="animate-pop-in w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
      <p class="font-mono text-xs font-semibold uppercase tracking-widest text-slate-400">404 · Not found</p>
      <h1 class="mt-2 text-xl font-bold text-slate-900">Page not found</h1>
      <p class="mt-2 text-sm text-slate-600">The page you opened does not exist or may have moved.</p>
      <div class="mt-6 flex flex-wrap justify-center gap-2">
        <UiButton variant="secondary" @click="tryAgain">Try again</UiButton>
        <UiButton variant="primary" @click="goDashboard">Go to dashboard</UiButton>
      </div>
    </div>
  </div>
</template>
