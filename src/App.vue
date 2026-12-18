<script setup lang="ts">
import { RouterView } from 'vue-router'
import UiToasts from '@/components/ui/UiToasts.vue'
import ActivityModal from '@/components/domain/ActivityModal.vue'
</script>

<template>
  <div class="min-h-screen w-full max-w-full overflow-x-clip">
    <RouterView />
    <ActivityModal />
    <UiToasts />
  </div>
</template>
