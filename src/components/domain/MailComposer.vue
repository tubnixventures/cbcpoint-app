<script setup lang="ts">
import { reactive, ref } from 'vue'
import { z } from 'zod'
import { useForm } from '@/composables/useForm'
import { mailApi } from '@/api/modules/mail'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import UiInput from '@/components/ui/UiInput.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiModal from '@/components/ui/UiModal.vue'

const props = defineProps<{
  mailboxId: string
  from: string
  initial?: { to?: string; subject?: string; text?: string; inReplyTo?: string }
}>()

const emit = defineEmits<{ (e: 'close'): void; (e: 'sent'): void }>()
const auth = useAuthStore()
const ui = useUiStore()
const saving = ref(false)

const schema = z.object({
  to: z.string().min(3, 'Add at least one recipient'),
  subject: z.string().min(1, 'Subject is required'),
  text: z.string().min(1, 'Write something first'),
})

const { values, errors, submitting, submit } = useForm(schema, {
  to: props.initial?.to ?? '',
  subject: props.initial?.subject ?? '',
  text: props.initial?.text ?? '',
})
const form = reactive(values)

function recipients(): string[] {
  return String(form.to ?? '')
    .split(/[,\n;]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function payload() {
  return {
    institutionId: auth.context?.activeInstitutionId,
    mailboxId: props.mailboxId,
    from: props.from,
    to: recipients(),
    subject: String(form.subject ?? ''),
    text: String(form.text ?? ''),
    ...(props.initial?.inReplyTo ? { inReplyTo: props.initial.inReplyTo } : {}),
  }
}

async function send() {
  await submit(async () => {
    const res = await ui.runActivity(
      {
        eventName: 'Sending email',
        loadingTitle: 'Sending email…',
        loadingMessage: `Delivering message to ${recipients().join(', ') || 'recipient'}.`,
        successTitle: 'Email sent',
        successMessage: 'Your message has been delivered.',
      },
      async () => mailApi.send(payload()),
    )
    if (res) {
      emit('sent')
      emit('close')
    }
    return res
  })
}

async function saveDraft() {
  saving.value = true
  try {
    const res = await ui.runActivity(
      {
        eventName: 'Saving draft',
        loadingTitle: 'Saving draft…',
        loadingMessage: 'Storing email draft in mailbox.',
        successTitle: 'Draft saved',
        successMessage: 'Your draft is saved and ready to resume anytime.',
      },
      async () => mailApi.saveDraft(payload()),
    )
    if (res) emit('close')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <UiModal title="Compose email" @close="emit('close')">
    <div class="grid gap-3">
      <UiInput label="From" :model-value="from" :disabled="true" @update:model-value="() => {}" />
      <UiInput label="To (comma-separated)" :model-value="String(form.to ?? '')" :error="errors.to"
        placeholder="parent@example.com" @update:model-value="form.to = $event" />
      <UiInput label="Subject" :model-value="String(form.subject ?? '')" :error="errors.subject"
        @update:model-value="form.subject = $event" />
      <UiTextarea label="Message" :model-value="String(form.text ?? '')" :error="errors.text" :rows="8"
        @update:model-value="form.text = $event" />
    </div>
    <template #footer>
      <UiButton variant="ghost" :loading="saving" @click="saveDraft">Save draft</UiButton>
      <UiButton variant="primary" :loading="submitting" @click="send">Send</UiButton>
    </template>
  </UiModal>
</template>
