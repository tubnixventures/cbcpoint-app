<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import UiAvatar from '@/components/ui/UiAvatar.vue'
import MemberSwitcher from '@/components/domain/MemberSwitcher.vue'

const auth = useAuthStore()
const ui = useUiStore()
const router = useRouter()

async function logout() {
  await auth.logout()
  void router.push({ name: 'login' })
}
</script>

<template>
  <header class="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
    <div class="mx-auto flex h-16 w-full min-w-0 max-w-7xl items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
      <button class="btn-ghost -ml-2 shrink-0 px-2 py-1 text-xl lg:hidden" aria-label="Open menu" @click="ui.toggleSidebar(true)">
        ☰
      </button>
      <MemberSwitcher />
      <div class="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-3">
        <RouterLink to="/notifications" class="btn-ghost relative px-2 py-1" aria-label="Notifications">
          <span class="text-lg">🔔</span>
        </RouterLink>
        <RouterLink to="/profile" class="flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-slate-100">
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
