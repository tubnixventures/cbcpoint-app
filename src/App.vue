<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import UiToasts from '@/components/ui/UiToasts.vue'
import ActivityModal from '@/components/domain/ActivityModal.vue'
import PwaBanner from '@/components/domain/PwaBanner.vue'
import { useSyncStore } from '@/stores/sync'

const sync = useSyncStore()

onMounted(() => {
  sync.init()
  if ('serviceWorker' in navigator && (import.meta.env.PROD || location.hostname !== 'localhost')) {
    window.addEventListener('load', () => {
      void navigator.serviceWorker.register('/sw.js').then((reg) => {
        reg.onupdatefound = () => {
          const worker = reg.installing
          if (!worker) return
          worker.onstatechange = () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              sync.swUpdateReady = true
            }
          }
        }
      })
    })
  }
})
</script>

<template>
  <div class="min-h-screen w-full max-w-full overflow-x-clip">
    <RouterView />
    <ActivityModal />
    <UiToasts />
    <PwaBanner />
  </div>
</template>
