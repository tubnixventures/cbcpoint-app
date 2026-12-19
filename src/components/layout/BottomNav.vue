<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const ui = useUiStore()

interface Tab {
  key: string
  label: string
  to?: string
  action?: () => void
  icon: string
  activeWhen: string[]
}

const tabs = computed<Tab[]>(() => {
  const items: Tab[] = [
    {
      key: 'home',
      label: 'Home',
      to: '/dashboard',
      icon: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',
      activeWhen: ['/dashboard'],
    },
  ]
  if (auth.hasInstitution) {
    items.push(
      {
        key: 'chats',
        label: 'Chats',
        to: '/communications',
        icon: 'M8 10h8m-8 4h5M21 12a9 9 0 0 1-13.2 7.9L3 21l1.1-4.4A9 9 0 1 1 21 12Z',
        activeWhen: ['/communications', '/friends'],
      },
      {
        key: 'calls',
        label: 'Calls',
        to: '/calls',
        icon: 'M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z',
        activeWhen: ['/calls'],
      },
      {
        key: 'clubs',
        label: 'Clubs',
        to: '/clubs',
        icon: 'M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.059 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z',
        activeWhen: ['/clubs', '/debates'],
      },
    )
  }
  items.push({
    key: 'menu',
    label: 'Menu',
    action: () => ui.toggleSidebar(true),
    icon: 'M4 6h16M4 12h16M4 18h16',
    activeWhen: [],
  })
  return items
})

function isActive(tab: Tab): boolean {
  return tab.activeWhen.some((prefix) => route.path === prefix || route.path.startsWith(`${prefix}/`))
}

function go(tab: Tab) {
  if (tab.action) {
    tab.action()
    return
  }
  if (tab.to) void router.push(tab.to)
}
</script>

<template>
  <nav
    class="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200/90 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    aria-label="Bottom navigation"
  >
    <div class="grid" :style="{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        class="flex min-w-0 flex-col items-center gap-0.5 px-1 pb-1.5 pt-2 text-[11px] font-medium transition-colors"
        :class="isActive(tab) ? 'text-brand-700' : 'text-slate-500 hover:text-slate-800'"
        :aria-current="isActive(tab) ? 'page' : undefined"
        @click="go(tab)"
      >
        <span
          class="flex h-7 items-center justify-center rounded-full px-4 transition-colors"
          :class="isActive(tab) ? 'bg-brand-50' : 'bg-transparent'"
        >
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" :d="tab.icon" />
          </svg>
        </span>
        {{ tab.label }}
      </button>
    </div>
  </nav>
</template>
