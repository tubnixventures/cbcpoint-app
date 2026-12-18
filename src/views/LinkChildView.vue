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
const form = reactive({ studentId: '', email: '', birthCertificateNumber: '', relationship: 'guardian' })

async function link() {
  const idVal = form.birthCertificateNumber.trim() || form.studentId.trim() || form.email.trim()
  if (idVal.length < 4) {
    ui.notify('error', 'Enter the learner email, birth certificate number, or student ID.')
    return
  }
  saving.value = true
  try {
    await ui.runActivity(
      {
        eventName: 'Linking learner',
        loadingTitle: 'Linking learner…',
        loadingMessage: 'Sending guardian link request for learner verification.',
        successTitle: 'Link request sent',
        successMessage: 'Sign in to manage your learners and view updates.',
        primaryLabel: 'Go to sign in',
        onPrimary: () => {
          sessionStorage.removeItem('cbcpoint.signupRole')
          void router.push({ name: 'login' })
        },
      },
      async () =>
        peopleApi.linkBootstrap(
          {
            ...(form.studentId.trim() ? { studentId: form.studentId.trim() } : {}),
            ...(form.email.trim() ? { email: form.email.trim() } : {}),
            ...(form.birthCertificateNumber.trim() ? { birthCertificateNumber: form.birthCertificateNumber.trim() } : {}),
            relationship: form.relationship,
          },
          token,
        ),
    )
  } finally {
    saving.value = false
  }
}

function skipToLogin() {
  sessionStorage.removeItem('cbcpoint.signupRole')
  void router.push({ name: 'login' })
}
</script>

<template>
  <UiCard title="Link your first learner" subtitle="Use their email, birth certificate number, or student ID — or create them after signing in.">
    <UiAlert v-if="!token" tone="error" class="mb-4">
      Your setup session expired. Please register again.
      <RouterLink to="/register" class="font-semibold underline">Back to registration</RouterLink>
    </UiAlert>
    <div v-else class="grid gap-3">
      <UiInput label="Learner email" :model-value="form.email" type="email" placeholder="learner@example.com"
        @update:model-value="form.email = $event" />
      <UiInput label="Or birth certificate number" :model-value="form.birthCertificateNumber" placeholder="BC12345678"
        @update:model-value="form.birthCertificateNumber = $event" />
      <UiInput label="Or learner student ID" :model-value="form.studentId" placeholder="std_…"
        @update:model-value="form.studentId = $event" />
      <UiSelect label="I am the learner's" :model-value="form.relationship"
        :options="[{ value: 'father', label: 'Father' }, { value: 'mother', label: 'Mother' }, { value: 'guardian', label: 'Guardian' }]"
        @update:model-value="form.relationship = $event" />
      <UiButton variant="primary" :loading="saving" @click="link">Send link request</UiButton>
      <UiButton variant="ghost" @click="skipToLogin">Skip & create learner on my dashboard after sign in</UiButton>
      <p class="text-xs text-slate-400">You can also create new learner accounts and reset their passwords directly on your parent dashboard.</p>
    </div>
  </UiCard>
</template>
