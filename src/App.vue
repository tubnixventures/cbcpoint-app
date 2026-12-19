<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterView, useRouter } from 'vue-router'
import UiToasts from '@/components/ui/UiToasts.vue'
import ActivityModal from '@/components/domain/ActivityModal.vue'
import PwaBanner from '@/components/domain/PwaBanner.vue'
import { useSyncStore } from '@/stores/sync'
import { callActions } from '@/stores/call'

const sync = useSyncStore()
const router = useRouter()

function handleSwPushOpen(event: MessageEvent) {
  const data = event.data as { type?: string; url?: string; action?: string } | null
  if (!data || data.type !== 'CBC_PUSH_OPEN' || typeof data.url !== 'string') return
  // Notification action taps (Answer/Decline) land on the call screen first.
  if (data.action === 'decline') void callActions().decline()
  else if (data.action === 'answer') void callActions().answer()
  if (data.url.startsWith('/')) void router.push(data.url).catch(() => {})
}

onMounted(() => {
  sync.init()
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', handleSwPushOpen)
  }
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
