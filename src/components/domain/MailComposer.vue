<script setup lang="ts">
import { computed, ref } from 'vue'
import { mailApi } from '@/api/modules/mail'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { htmlToText } from '@/utils/sanitizeHtml'
import RichEditor from '@/components/ui/RichEditor.vue'
import UiButton from '@/components/ui/UiButton.vue'

const props = defineProps<{
  mailboxId: string
  from: string
  initial?: { to?: string; subject?: string; text?: string; inReplyTo?: string }
}>()

const emit = defineEmits<{ (e: 'close'): void; (e: 'sent'): void }>()
const auth = useAuthStore()
const ui = useUiStore()

const MAX_RECIPIENTS = 1000
const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/

const to = ref<string[]>((props.initial?.to ?? '').split(/[,\n;]/).map((s) => s.trim()).filter(Boolean))
const cc = ref<string[]>([])
const bcc = ref<string[]>([])
const draft = ref('')
const activeList = ref<'to' | 'cc' | 'bcc'>('to')
const showCc = ref(false)
const showBcc = ref(false)
const subject = ref(props.initial?.subject ?? '')
const html = ref(props.initial?.text ? `<p>${props.initial.text.replace(/\n/g, '<br>')}</p>` : '')
const sending = ref(false)
const saving = ref(false)
const minimized = ref(false)

const totalRecipients = computed(() => to.value.length + cc.value.length + bcc.value.length)
const invalidCount = computed(
  () => [...to.value, ...cc.value, ...bcc.value].filter((e) => !EMAIL_RE.test(e)).length,
)

function lists(): Record<'to' | 'cc' | 'bcc', string[]> {
  return { to: to.value, cc: cc.value, bcc: bcc.value }
}

function commitDraft() {
  const parts = draft.value.split(/[,\n;]/).map((s) => s.trim()).filter(Boolean)
  draft.value = ''
  if (!parts.length) return
  const list = lists()[activeList.value]
  for (const part of parts) {
    if (totalRecipients.value >= MAX_RECIPIENTS) {
      ui.notify('error', `Recipient limit reached (${MAX_RECIPIENTS}).`)
      break
    }
    if (!list.includes(part)) list.push(part)
  }
}

function remove(list: 'to' | 'cc' | 'bcc', email: string) {
  const arr = lists()[list]
  const i = arr.indexOf(email)
  if (i >= 0) arr.splice(i, 1)
}

function pasteEmails(e: ClipboardEvent) {
  const text = e.clipboardData?.getData('text') ?? ''
  if (!/[,\n;]/.test(text) && EMAIL_RE.test(text.trim())) return // single email: default input
  e.preventDefault()
  draft.value = `${draft.value} ${text}`
  commitDraft()
}

function payload() {
  const text = htmlToText(html.value)
  return {
    institutionId: auth.context?.activeInstitutionId,
    mailboxId: props.mailboxId,
    from: props.from,
    to: to.value,
    cc: cc.value,
    bcc: bcc.value,
    subject: subject.value.trim(),
    text,
    html: html.value,
    ...(props.initial?.inReplyTo ? { inReplyTo: props.initial.inReplyTo } : {}),
  }
}

function validate(): string | null {
  if (!to.value.length) return 'Add at least one recipient.'
  if (invalidCount.value > 0) return `${invalidCount.value} address${invalidCount.value > 1 ? 'es are' : ' is'} invalid — fix or remove them.`
  if (!subject.value.trim()) return 'Subject is required.'
  if (!htmlToText(html.value)) return 'Write something first.'
  return null
}

async function send() {
  const problem = validate()
  if (problem) {
    ui.notify('error', problem)
    return
  }
  const res = await ui.runActivity(
    {
      eventName: 'Sending email',
      loadingTitle: 'Sending email…',
      loadingMessage: `Delivering to ${totalRecipients.value} recipient${totalRecipients.value > 1 ? 's' : ''}.`,
      successTitle: 'Email sent',
      successMessage: 'Your message has been delivered.',
    },
    async () => mailApi.send(payload()),
  )
  if (res) {
    emit('sent')
    emit('close')
  }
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
  <div class="fixed inset-0 z-40 sm:inset-auto sm:bottom-0 sm:right-4 sm:w-[520px] lg:w-[600px]" role="dialog" aria-label="Compose email">
    <div class="flex h-full flex-col overflow-hidden bg-white shadow-2xl sm:max-h-[85vh] sm:rounded-t-2xl sm:border sm:border-b-0 sm:border-slate-300">
      <div class="flex items-center gap-2 bg-slate-900 px-4 py-2.5 text-white">
        <p class="min-w-0 flex-1 truncate text-sm font-medium">New message</p>
        <span class="hidden shrink-0 rounded-full bg-white/15 px-2 py-0.5 text-[11px] sm:inline">
          {{ totalRecipients }}/{{ MAX_RECIPIENTS }}
        </span>
        <button type="button" class="hidden rounded p-1 hover:bg-white/15 sm:block" title="Minimize" @click="minimized = !minimized">–</button>
        <button type="button" class="rounded p-1 hover:bg-white/15" title="Close" @click="emit('close')">✕</button>
      </div>
      <div v-if="!minimized" class="flex min-h-0 flex-1 flex-col">
        <div class="grid shrink-0 gap-0 border-b border-slate-200 text-sm">
          <div class="flex items-start gap-2 border-b border-slate-100 px-4 py-2">
            <span class="w-8 shrink-0 pt-1 text-slate-400">To</span>
            <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
              <span
                v-for="email in to"
                :key="email"
                class="inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-xs"
                :class="EMAIL_RE.test(email) ? 'border-slate-300 bg-slate-100 text-slate-700' : 'border-red-300 bg-red-50 text-red-700'"
              >
                <span class="truncate">{{ email }}</span>
                <button type="button" class="font-bold" @click="remove('to', email)">×</button>
              </span>
              <input
                v-model="draft"
                class="min-w-[120px] flex-1 bg-transparent py-0.5 text-sm outline-none"
                placeholder="Add recipients…"
                @focus="activeList = 'to'"
                @keydown.enter.prevent="commitDraft"
                @keydown.tab="commitDraft"
                @keydown.space="draft.includes('@') && commitDraft()"
                @blur="commitDraft"
                @paste="activeList = 'to'; pasteEmails($event)"
              />
            </div>
            <div class="flex shrink-0 gap-1 pt-1 text-xs font-medium text-slate-500">
              <button type="button" class="hover:text-slate-900" @click="showCc = !showCc; activeList = 'cc'">Cc</button>
              <button type="button" class="hover:text-slate-900" @click="showBcc = !showBcc; activeList = 'bcc'">Bcc</button>
            </div>
          </div>
          <div v-if="showCc" class="flex items-start gap-2 border-b border-slate-100 px-4 py-2">
            <span class="w-8 shrink-0 pt-1 text-slate-400">Cc</span>
            <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
              <span
                v-for="email in cc"
                :key="email"
                class="inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-xs"
                :class="EMAIL_RE.test(email) ? 'border-slate-300 bg-slate-100 text-slate-700' : 'border-red-300 bg-red-50 text-red-700'"
              >
                <span class="truncate">{{ email }}</span>
                <button type="button" class="font-bold" @click="remove('cc', email)">×</button>
              </span>
              <input
                v-model="draft"
                class="min-w-[120px] flex-1 bg-transparent py-0.5 text-sm outline-none"
                placeholder="Add Cc…"
                @focus="activeList = 'cc'"
                @keydown.enter.prevent="commitDraft"
                @keydown.tab="commitDraft"
                @blur="commitDraft"
                @paste="activeList = 'cc'; pasteEmails($event)"
              />
            </div>
          </div>
          <div v-if="showBcc" class="flex items-start gap-2 border-b border-slate-100 px-4 py-2">
            <span class="w-8 shrink-0 pt-1 text-slate-400">Bcc</span>
            <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
              <span
                v-for="email in bcc"
                :key="email"
                class="inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-xs"
                :class="EMAIL_RE.test(email) ? 'border-slate-300 bg-slate-100 text-slate-700' : 'border-red-300 bg-red-50 text-red-700'"
              >
                <span class="truncate">{{ email }}</span>
                <button type="button" class="font-bold" @click="remove('bcc', email)">×</button>
              </span>
              <input
                v-model="draft"
                class="min-w-[120px] flex-1 bg-transparent py-0.5 text-sm outline-none"
                placeholder="Add Bcc…"
                @focus="activeList = 'bcc'"
                @keydown.enter.prevent="commitDraft"
                @keydown.tab="commitDraft"
                @blur="commitDraft"
                @paste="activeList = 'bcc'; pasteEmails($event)"
              />
            </div>
          </div>
          <input
            v-model="subject"
            class="w-full bg-transparent px-4 py-2.5 text-sm font-medium outline-none placeholder:font-normal placeholder:text-slate-400"
            placeholder="Subject"
          />
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto p-3">
          <RichEditor v-model="html" placeholder="Write your message…" min-height="180px" :compact="false" />
        </div>
        <div class="flex shrink-0 items-center gap-2 border-t border-slate-200 px-4 py-2.5">
          <UiButton variant="primary" :loading="sending" @click="send">Send</UiButton>
          <UiButton variant="ghost" :loading="saving" @click="saveDraft">Save draft</UiButton>
          <span class="ml-auto text-xs text-slate-400 sm:hidden">{{ totalRecipients }}/{{ MAX_RECIPIENTS }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
