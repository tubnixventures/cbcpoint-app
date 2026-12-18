<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useSyncStore } from '@/stores/sync'
import { useUiStore } from '@/stores/ui'
import UiButton from '@/components/ui/UiButton.vue'
import AppLogo from '@/components/ui/AppLogo.vue'

const sync = useSyncStore()
const ui = useUiStore()
const canInstall = ref(false)
const dismissed = ref(sessionStorage.getItem('cbcpoint.installDismissed') === '1')
let deferredPrompt: { prompt: () => Promise<void> } | null = null

onMounted(() => {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event as unknown as { prompt: () => Promise<void> }
    canInstall.value = true
  })
  window.addEventListener('appinstalled', () => {
    canInstall.value = false
    ui.notify('success', 'CBCPoint installed — find it on your home screen.')
  })
})

async function install() {
  if (!deferredPrompt) return
  await deferredPrompt.prompt()
  deferredPrompt = null
  canInstall.value = false
}

function dismiss() {
  dismissed.value = true
  sessionStorage.setItem('cbcpoint.installDismissed', '1')
}
</script>

<template>
  <div>
    <div v-if="sync.swUpdateReady"
      class="fixed inset-x-0 bottom-0 z-50 border-t border-brand-200 bg-brand-900 px-4 py-3 text-white">
      <div class="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
        <p class="text-sm">A new version of CBCPoint is ready.</p>
        <UiButton variant="secondary" class="!bg-white" @click="sync.applySwUpdate()">Refresh now</UiButton>
      </div>
    </div>
    <div v-else-if="canInstall && !dismissed"
      class="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
      <div class="mx-auto flex max-w-4xl items-center gap-3">
        <AppLogo :size="36" />
        <p class="min-w-0 flex-1 text-sm text-slate-600">
          Install <strong class="text-slate-900">CBCPoint</strong> for offline registers and one-tap access.
        </p>
        <UiButton variant="ghost" @click="dismiss()">Later</UiButton>
        <UiButton variant="primary" @click="install()">Install</UiButton>
      </div>
    </div>
  </div>
</template>
