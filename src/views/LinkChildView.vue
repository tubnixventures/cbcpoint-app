<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { peopleApi } from '@/api/modules/people'
import { useUiStore } from '@/stores/ui'
import UiCard from '@/components/ui/UiCard.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiAlert from '@/components/ui/UiAlert.vue'

const router = useRouter()
const ui = useUiStore()
const token = sessionStorage.getItem('cbcpoint.onboarding') ?? ''
const saving = ref(false)
const form = reactive({ studentId: '', relationship: 'guardian' })

async function link() {
  if (form.studentId.trim().length < 4) {
    ui.notify('error', 'Enter the learner student ID from the school.')
    return
  }
  saving.value = true
  try {
    await peopleApi.linkBootstrap({ studentId: form.studentId.trim(), relationship: form.relationship }, token)
    sessionStorage.removeItem('cbcpoint.signupRole')
    ui.notify('success', 'Request sent. Sign in and wait for the learner to approve.')
    void router.push({ name: 'login' })
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <UiCard title="Link your first learner" subtitle="Use the student ID the school gave you.">
    <UiAlert v-if="!token" tone="error" class="mb-4">
      Your setup session expired. Please register again.
      <RouterLink to="/register" class="font-semibold underline">Back to registration</RouterLink>
    </UiAlert>
    <div v-else class="grid gap-3">
      <UiInput label="Learner student ID" :model-value="form.studentId" placeholder="std_…" required
        @update:model-value="form.studentId = $event" />
      <UiSelect label="I am the learner's" :model-value="form.relationship"
        :options="[{ value: 'father', label: 'Father' }, { value: 'mother', label: 'Mother' }, { value: 'guardian', label: 'Guardian' }]"
        @update:model-value="form.relationship = $event" />
      <UiButton variant="primary" :loading="saving" @click="link">Send link request</UiButton>
      <p class="text-xs text-slate-400">The learner approves in the app and shares a 6-digit code you enter after signing in.</p>
    </div>
  </UiCard>
</template>
