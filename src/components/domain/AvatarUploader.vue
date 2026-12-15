<script setup lang="ts">
import { ref } from 'vue'
import { uploadBytes } from '@/api/client'
import { authApi } from '@/api/modules/auth'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import UiAvatar from '@/components/ui/UiAvatar.vue'
import UiButton from '@/components/ui/UiButton.vue'

const auth = useAuthStore()
const ui = useUiStore()
const uploading = ref(false)
const preview = ref<string | null>(null)

async function pick(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    ui.notify('error', 'Use a PNG, JPEG, or WebP photo')
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    ui.notify('error', 'Photo must be under 5 MB')
    return
  }
  uploading.value = true
  try {
    const { file: rec, upload } = await authApi.avatarUploadUrl({
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    })
    await uploadBytes(upload.url, file, file.type)
    await authApi.avatarConfirm(String(rec.id))
    await auth.fetchProfile()
    preview.value = URL.createObjectURL(file)
    ui.notify('success', 'Profile photo updated')
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    uploading.value = false
  }
}

async function remove() {
  try {
    await authApi.avatarRemove()
    preview.value = null
    await auth.fetchProfile()
    ui.notify('success', 'Profile photo removed')
  } catch (err) {
    ui.notify('error', (err as Error).message)
  }
}
</script>

<template>
  <div class="flex items-center gap-4">
    <UiAvatar :name="String(auth.profile?.fullName ?? auth.context?.fullName ?? '?')" :src="preview" size="lg" />
    <div class="flex flex-wrap gap-2">
      <label class="btn-secondary cursor-pointer">
        {{ uploading ? 'Uploading…' : 'Change photo' }}
        <input type="file" accept="image/png,image/jpeg,image/webp" class="hidden" :disabled="uploading" @change="pick" />
      </label>
      <UiButton variant="ghost" :disabled="uploading" @click="remove">Remove</UiButton>
    </div>
  </div>
</template>
