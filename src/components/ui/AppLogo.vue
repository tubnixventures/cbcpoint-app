<script setup lang="ts">
withDefaults(defineProps<{ size?: number; rounded?: string }>(), { size: 32, rounded: 'rounded-lg' })
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 128 128" :class="rounded" role="img" aria-label="CBCPoint">
    <defs>
      <linearGradient id="cbc-app-logo" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#2b6bed" />
        <stop offset="1" stop-color="#233876" />
      </linearGradient>
    </defs>
    <rect width="128" height="128" rx="28" fill="url(#cbc-app-logo)" />
    <text x="64" y="85" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="50" letter-spacing="-1" fill="#ffffff">CBC</text>
  </svg>
</template>
