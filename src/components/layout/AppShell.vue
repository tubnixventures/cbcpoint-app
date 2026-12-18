<script setup lang="ts">
import AppSidebar from './AppSidebar.vue'
import AppTopbar from './AppTopbar.vue'
</script>

<template>
  <div class="min-h-screen w-full max-w-full overflow-x-clip bg-slate-100">
    <AppSidebar />
    <div class="w-full min-w-0 max-w-full lg:pl-64">
      <AppTopbar />
      <main class="mx-auto w-full min-w-0 max-w-7xl overflow-x-clip px-4 py-6 sm:px-6 lg:px-8">
        <RouterView v-slot="{ Component }">
          <div class="w-full min-w-0 max-w-full">
            <component :is="Component" />
          </div>
        </RouterView>
      </main>
    </div>
  </div>
</template>
