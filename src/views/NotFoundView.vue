<script setup lang="ts">
import UiEmpty from '@/components/ui/UiEmpty.vue'
import UiButton from '@/components/ui/UiButton.vue'
</script>

<template>
  <div class="flex min-h-screen items-center justify-center px-4">
    <div class="w-full max-w-md">
      <UiEmpty title="Page not found" hint="The page you opened does not exist or moved.">
        <template #actions>
          <RouterLink to="/dashboard"><UiButton variant="primary">Go to dashboard</UiButton></RouterLink>
        </template>
      </UiEmpty>
    </div>
  </div>
</template>
