<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { mailApi, type MailFolder, type MailMessage } from '@/api/modules/mail'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { sanitizeHtml } from '@/utils/sanitizeHtml'
import PageHeader from '@/components/domain/PageHeader.vue'
import MailComposer from '@/components/domain/MailComposer.vue'
import ConfirmModal from '@/components/domain/ConfirmModal.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiEmpty from '@/components/ui/UiEmpty.vue'
import UiAlert from '@/components/ui/UiAlert.vue'
import UiErrorState from '@/components/ui/UiErrorState.vue'

const route = useRoute()
const auth = useAuthStore()
const ui = useUiStore()
const mailboxId = String(route.params.mailboxId)
const isAudit = computed(() => route.query.audit === '1')
const iid = () => auth.context?.activeInstitutionId ?? ''

const folder = ref<MailFolder>('inbox')
const q = ref('')
const items = ref<MailMessage[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const selected = ref<Set<string>>(new Set())
const reader = ref<MailMessage | null>(null)
const composer = reactive<{ open: boolean; initial?: Record<string, string> }>({ open: false })
const confirm = reactive<{
  open: boolean
  title: string
  message: string
  confirmLabel: string
  action: string
  ids: string[]
}>({ open: false, title: '', message: '', confirmLabel: 'Delete', action: '', ids: [] })

async function load() {
  loading.value = true
  error.value = null
  selected.value = new Set()
  const searchParam = q.value ? { q: q.value } : {}
  const auditParam = isAudit.value ? { audit: '1' } : {}
  try {
    if (folder.value === 'drafts') {
      const res = await mailApi.drafts(mailboxId, iid(), { ...searchParam, ...auditParam })
      items.value = res.items ?? []
    } else if (isAudit.value) {
      try {
        const res = await mailApi.auditMessages(iid(), { mailboxId, folder: folder.value, limit: 50, ...searchParam })
        items.value = res.items ?? []
      } catch {
        const res = await mailApi.messages(mailboxId, {
          folder: folder.value,
          institutionId: iid(),
          limit: 50,
          ...searchParam,
          ...auditParam,
        })
        items.value = res.items ?? []
      }
    } else {
      const res = await mailApi.messages(mailboxId, {
        folder: folder.value,
        institutionId: iid(),
        limit: 50,
        ...searchParam,
      })
      items.value = res.items ?? []
    }
  } catch (err) {
    error.value = (err as Error).message
  } finally {
    loading.value = false
  }
}

const mailboxAddress = ref('')

onMounted(async () => {
  try {
    const box = await mailApi.getMailbox(mailboxId, iid())
    mailboxAddress.value = String(box.address ?? '')
  } catch {
    mailboxAddress.value = ''
  }
  void load()
})
watch(folder, load)

function setFolder(v: string) {
  folder.value = v as MailFolder
}

function toggle(id: string) {
  const next = new Set(selected.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  selected.value = next
}

async function open(id: string) {
  try {
    const msg = await mailApi.getMessage(id, iid(), isAudit.value ? { audit: '1' } : undefined)
    reader.value = msg
    if (!msg.isRead && !isAudit.value) {
      await mailApi.setRead(id, iid(), true).catch(() => {})
      const row = items.value.find((m) => m.id === id)
      if (row) row.isRead = true
    }
  } catch (err) {
    ui.notify('error', (err as Error).message)
  }
}

async function runBulk(action: string, ids: string[]) {
  const eventLabels: Record<string, string> = {
    delete_permanent: 'Deleting messages permanently',
    trash: 'Moving messages to trash',
    archive: 'Archiving messages',
    restore: 'Restoring messages',
    mark_read: 'Marking messages read',
  }
  const eventName = eventLabels[action] ?? 'Updating mailbox messages'
  const res = await ui.runActivity(
    {
      eventName,
      loadingTitle: `${eventName}…`,
      loadingMessage: `Processing ${ids.length} message${ids.length > 1 ? 's' : ''}.`,
      successTitle: 'Mailbox updated',
      successMessage: 'Your selected messages have been updated.',
    },
    async () => {
      const outcome = await mailApi.bulk({ institutionId: iid(), mailboxId, messageIds: ids, action })
      if (outcome.failed && !outcome.succeeded) {
        throw new Error(`${outcome.failed} message(s) could not be updated.`)
      }
      return outcome
    },
  )
  if (res) {
    reader.value = null
    void load()
  }
}

function askBulk(action: string, overrideIds?: string[]) {
  const ids = overrideIds ?? Array.from(selected.value)
  if (!ids.length) return
  if (action === 'trash') {
    confirm.title = 'Move to trash?'
    confirm.message = `${ids.length} message${ids.length > 1 ? 's' : ''} will be moved to Trash.`
    confirm.confirmLabel = 'Delete to trash'
    confirm.action = 'trash'
    confirm.ids = ids
    confirm.open = true
  } else if (action === 'delete_permanent') {
    confirm.title = 'Delete forever?'
    confirm.message = `${ids.length} message${ids.length > 1 ? 's' : ''} will be permanently deleted. This cannot be undone.`
    confirm.confirmLabel = 'Delete forever'
    confirm.action = 'delete_permanent'
    confirm.ids = ids
    confirm.open = true
  } else {
    void runBulk(action, ids)
  }
}

function askEmptyTrash() {
  if (!items.value.length) return
  confirm.title = 'Empty trash?'
  confirm.message = `All ${items.value.length} messages in trash will be permanently deleted.`
  confirm.confirmLabel = 'Empty trash'
  confirm.action = 'empty_trash'
  confirm.ids = items.value.map((m) => m.id)
  confirm.open = true
}

function onConfirm() {
  confirm.open = false
  const action = confirm.action === 'empty_trash' ? 'delete_permanent' : confirm.action
  void runBulk(action, confirm.ids)
}

function replyPrefill(forward: boolean) {
  if (!reader.value) return
  const m = reader.value
  composer.initial = forward
    ? { subject: `Fwd: ${m.subject}`, text: `\n\n--- Forwarded ---\n${m.text ?? m.snippet ?? ''}` }
    : { to: m.from, subject: `Re: ${m.subject}`, inReplyTo: m.id }
  reader.value = null
  composer.open = true
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader
      :title="isAudit ? `Audit staff inbox${mailboxAddress ? ` · ${mailboxAddress}` : ''}` : `Mailbox${mailboxAddress ? ` · ${mailboxAddress}` : ''}`"
      :subtitle="isAudit ? 'Institution root security & compliance inspection.' : 'Trash is kept for 30 days, then permanently deleted.'"
    >
      <template v-if="!isAudit" #actions>
        <UiButton variant="primary" @click="composer.open = true; composer.initial = {}">Compose</UiButton>
      </template>
    </PageHeader>
    <UiAlert v-if="isAudit" tone="info">
      Audit Mode: Reading staff mailbox without altering unread state.
    </UiAlert>
    <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <UiTabs :model-value="folder" :tabs="[
        { id: 'inbox', label: 'Inbox' },
        { id: 'sent', label: 'Sent' },
        { id: 'drafts', label: 'Drafts' },
        { id: 'archive', label: 'Archived' },
        { id: 'trash', label: 'Trash' },
      ]" @update:model-value="setFolder" />
      <div class="w-full min-w-0 sm:max-w-sm">
        <SearchBar v-model="q" placeholder="Search subject, sender, content…" :loading="loading" @search="load" @clear="load" />
      </div>
    </div>
    <UiErrorState v-if="error" :message="error" @retry="load" />
    <UiCard v-else>
      <div v-if="!isAudit && selected.size" class="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-2">
        <span class="text-sm font-semibold">{{ selected.size }} selected</span>
        <UiButton variant="ghost" @click="askBulk('trash')">Trash</UiButton>
        <UiButton variant="ghost" @click="askBulk('archive')">Archive</UiButton>
        <UiButton v-if="folder === 'trash'" variant="ghost" @click="askBulk('restore')">Restore</UiButton>
        <UiButton variant="ghost" @click="askBulk('mark_read')">Mark read</UiButton>
        <UiButton variant="ghost" @click="askBulk('delete_permanent')">Delete forever</UiButton>
      </div>
      <div v-else-if="!isAudit && folder === 'trash' && items.length" class="mb-3">
        <UiButton variant="secondary" @click="askEmptyTrash">Empty trash</UiButton>
      </div>
      <p v-if="loading" class="py-8 text-center text-sm text-slate-400">Loading…</p>
      <UiEmpty v-else-if="!items.length" title="Nothing here" hint="This folder is empty." />
      <ul v-else class="divide-y divide-slate-100">
        <li v-for="m in items" :key="m.id" class="flex cursor-pointer items-start gap-3 py-3 hover:bg-slate-50" @click="open(m.id)">
          <input v-if="!isAudit" type="checkbox" :checked="selected.has(m.id)" class="mt-1" aria-label="Select message"
            @click.stop="toggle(m.id)" />
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <span v-if="!m.isRead" class="h-2 w-2 shrink-0 rounded-full bg-brand-600" />
              <p class="truncate text-sm font-semibold">{{ m.from }}</p>
              <UiBadge v-if="folder === 'trash' && m.trashedAt" tone="slate">auto-deletes {{ m.trashedAt.slice(0, 10) }}</UiBadge>
            </div>
            <p class="truncate text-sm">{{ m.subject }}</p>
            <p class="truncate text-xs text-slate-400">{{ m.snippet }}</p>
          </div>
        </li>
      </ul>
    </UiCard>
    <UiModal v-if="reader" :title="reader.subject" @close="reader = null">
      <p class="break-words text-xs text-slate-500">From {{ reader.from }} · To {{ reader.to.join(', ') }}</p>
      <div v-if="reader.html" class="rich-read mt-3 break-words text-sm" v-html="sanitizeHtml(reader.html)" />
      <p v-else class="mt-3 whitespace-pre-wrap break-words text-sm">{{ reader.text ?? reader.snippet }}</p>
      <template v-if="!isAudit" #footer>
        <UiButton variant="ghost" @click="replyPrefill(false)">Reply</UiButton>
        <UiButton variant="ghost" @click="replyPrefill(true)">Forward</UiButton>
        <UiButton v-if="folder === 'trash'" variant="secondary" @click="reader && runBulk('restore', [reader.id])">Restore</UiButton>
        <UiButton v-else variant="danger" @click="reader && askBulk('trash', [reader.id])">Delete</UiButton>
      </template>
    </UiModal>
    <MailComposer v-if="composer.open" :mailbox-id="mailboxId" :from="mailboxAddress"
      :initial="composer.initial" @close="composer.open = false" @sent="load" />
    <ConfirmModal v-if="confirm.open" :title="confirm.title" :message="confirm.message"
      :confirm-label="confirm.confirmLabel" danger @close="confirm.open = false" @confirm="onConfirm" />
  </div>
</template>
