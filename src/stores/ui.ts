import { ref } from 'vue'
import { defineStore } from 'pinia'
import { nanoid } from 'nanoid'

export interface Toast {
  id: string
  kind: 'success' | 'error' | 'info'
  message: string
}

export const useUiStore = defineStore('ui', () => {
  const sidebarOpen = ref(false)
  const toasts = ref<Toast[]>([])

  function toggleSidebar(force?: boolean) {
    sidebarOpen.value = force ?? !sidebarOpen.value
  }

  function notify(kind: Toast['kind'], message: string, ttlMs = 4500) {
    const id = nanoid(10)
    toasts.value.push({ id, kind, message })
    window.setTimeout(() => dismiss(id), ttlMs)
  }

  function dismiss(id: string) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  return { sidebarOpen, toasts, toggleSidebar, notify, dismiss }
})
