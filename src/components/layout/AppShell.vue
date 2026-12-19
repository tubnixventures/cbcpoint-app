<script setup lang="ts">
import AppSidebar from './AppSidebar.vue'
import AppTopbar from './AppTopbar.vue'
import BottomNav from './BottomNav.vue'
import CallManager from '@/components/domain/CallManager.vue'
import CallOverlay from '@/components/domain/CallOverlay.vue'
</script>

<template>
  <div class="min-h-screen w-full max-w-full overflow-x-clip bg-slate-100">
    <CallManager />
    <CallOverlay />
    <AppSidebar />
    <div class="w-full min-w-0 max-w-full lg:pl-64">
      <AppTopbar />
      <BottomNav />
      <main class="mx-auto w-full min-w-0 max-w-7xl overflow-x-clip px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-10">
        <RouterView v-slot="{ Component }">
          <div class="w-full min-w-0 max-w-full">
            <component :is="Component" />
          </div>
        </RouterView>
      </main>
    </div>
  </div>
</template>
