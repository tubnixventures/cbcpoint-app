<script setup lang="ts">
import { ref } from 'vue'
import { uploadBytes } from '@/api/client'
import { authApi } from '@/api/modules/auth'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import ConfirmModal from '@/components/domain/ConfirmModal.vue'
import UiAvatar from '@/components/ui/UiAvatar.vue'
import UiButton from '@/components/ui/UiButton.vue'

const auth = useAuthStore()
const ui = useUiStore()
const uploading = ref(false)
const preview = ref<string | null>(null)
const confirmRemove = ref(false)

async function pick(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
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
  const done = await ui.runActivity(
    {
      eventName: 'Uploading profile photo',
      loadingTitle: 'Uploading profile photo…',
      loadingMessage: `Uploading ${file.name} securely.`,
      successTitle: 'Profile photo updated',
      successMessage: 'Your new profile photo is saved.',
    },
    async () => {
      const { file: rec, upload } = await authApi.avatarUploadUrl({
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
      })
      await uploadBytes(upload.url, file, file.type)
      await authApi.avatarConfirm(String(rec.id))
      await auth.fetchProfile()
      preview.value = URL.createObjectURL(file)
      return true
    },
  )
  uploading.value = false
  if (!done) preview.value = null
}

async function remove() {
  confirmRemove.value = false
  await ui.runActivity(
    {
      eventName: 'Deleting profile photo',
      loadingTitle: 'Removing profile photo…',
      loadingMessage: 'Deleting your current profile photo.',
      successTitle: 'Profile photo deleted',
      successMessage: 'Your profile photo has been removed.',
    },
    async () => {
      await authApi.avatarRemove()
      preview.value = null
      await auth.fetchProfile()
      return true
    },
  )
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
      <UiButton variant="ghost" :disabled="uploading" @click="confirmRemove = true">Remove</UiButton>
    </div>
    <ConfirmModal
      v-if="confirmRemove"
      title="Delete profile photo?"
      message="Your current profile photo will be permanently deleted."
      confirm-label="Delete"
      danger
      @close="confirmRemove = false"
      @confirm="remove"
    />
  </div>
</template>
