<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import UiAvatar from '@/components/ui/UiAvatar.vue'
import AppLogo from '@/components/ui/AppLogo.vue'
import MemberSwitcher from '@/components/domain/MemberSwitcher.vue'
import PwaStatus from '@/components/domain/PwaStatus.vue'

const auth = useAuthStore()
const ui = useUiStore()
const router = useRouter()

async function logout() {
  await auth.logout()
  void router.push({ name: 'login' })
}
</script>

<template>
  <header class="sticky top-0 z-20 w-full max-w-full overflow-x-clip border-b border-slate-200/90 bg-white/95 backdrop-blur">
    <div class="mx-auto flex h-14 w-full min-w-0 max-w-7xl items-center gap-2.5 px-4 sm:gap-3 sm:px-6 lg:px-8">
      <button
        class="btn-ghost shrink-0 p-1.5 lg:hidden"
        aria-label="Open menu"
        @click="ui.toggleSidebar(true)"
      >
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      <RouterLink to="/dashboard" class="flex shrink-0 items-center gap-2 lg:hidden" aria-label="CBCPoint home">
        <AppLogo :size="28" />
      </RouterLink>
      <MemberSwitcher />
      <div class="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
        <PwaStatus />
        <RouterLink to="/notifications" class="btn-ghost relative px-2 py-1.5" aria-label="Notifications">
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
            />
          </svg>
        </RouterLink>
        <RouterLink to="/profile" class="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-slate-100">
          <UiAvatar :name="auth.context?.fullName ?? '?'" size="sm" />
          <span class="hidden max-w-[140px] truncate text-sm font-medium text-slate-700 md:block">
            {{ auth.context?.fullName }}
          </span>
        </RouterLink>
        <button class="btn-secondary hidden !px-3 !py-1.5 sm:inline-flex" @click="logout">Sign out</button>
      </div>
    </div>
  </header>
</template>
