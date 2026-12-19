<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { callsApi, connectApi, type ChatMessage, type Conversation } from '@/api/modules/connect'
import { useRealtimeSocket } from '@/composables/useRealtimeSocket'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import UiAvatar from '@/components/ui/UiAvatar.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiEmpty from '@/components/ui/UiEmpty.vue'

const auth = useAuthStore()
const ui = useUiStore()
const me = computed(() => auth.context?.userId ?? '')

const conversations = ref<Conversation[]>([])
const loading = ref(false)
const search = ref('')
const activeId = ref<string | null>(null)
const messages = ref<ChatMessage[]>([])
const loadingThread = ref(false)
const draft = ref('')
const sending = ref(false)
const typingUsers = ref<Record<string, string>>({})
const showNewChat = ref(false)
const newChatSearch = ref('')
const newChatCandidates = ref<Array<{ userId: string; name: string; kind: string }>>([])
const threadEl = ref<HTMLElement | null>(null)
let typingTimer: ReturnType<typeof setTimeout> | null = null
let typingSentAt = 0

const active = computed(() => conversations.value.find((c) => c.id === activeId.value) ?? null)
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return conversations.value
  return conversations.value.filter((c) => c.title.toLowerCase().includes(q))
})

function fmtTime(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function fmtDay(iso: string): string {
  const d = new Date(iso)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
}

function fmtListTime(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  const today = new Date()
  if (d.toDateString() === today.toDateString()) return fmtTime(iso)
  const weekAgo = new Date()
  weekAgo.setDate(today.getDate() - 6)
  if (d >= weekAgo) return d.toLocaleDateString([], { weekday: 'short' })
  return d.toLocaleDateString([], { day: 'numeric', month: 'numeric', year: '2-digit' })
}

function isMine(m: ChatMessage): boolean {
  return m.senderUserId === me.value
}

/** Single tick sent · double tick seen by someone · blue seen by everyone else. */
function tickState(m: ChatMessage, participants: string[]): 'sent' | 'seen' | 'read' {
  const others = participants.filter((id) => id !== m.senderUserId)
  if (others.length === 0) return 'read'
  const seen = others.filter((id) => m.readByUserIds.includes(id)).length
  if (seen >= others.length) return 'read'
  if (seen > 0) return 'seen'
  return 'sent'
}

function hasUnread(c: Conversation): boolean {
  const last = c.lastMessage
  return Boolean(last && last.senderUserId !== me.value && !last.readByUserIds.includes(me.value))
}

function threadWithDividers(list: ChatMessage[]): Array<{ kind: 'day'; label: string } | { kind: 'msg'; msg: ChatMessage }> {
  const out: Array<{ kind: 'day'; label: string } | { kind: 'msg'; msg: ChatMessage }> = []
  let lastDay = ''
  for (const msg of list) {
    const day = new Date(msg.createdAt).toDateString()
    if (day !== lastDay) {
      lastDay = day
      out.push({ kind: 'day', label: fmtDay(msg.createdAt) })
    }
    out.push({ kind: 'msg', msg })
  }
  return out
}

async function loadConversations() {
  loading.value = true
  try {
    conversations.value = await connectApi.conversations()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not load chats.')
  } finally {
    loading.value = false
  }
}

let socket: ReturnType<typeof useRealtimeSocket> | null = null

function teardownSocket() {
  socket?.disconnect()
  socket = null
  typingUsers.value = {}
}

function scrollBottom() {
  void nextTick(() => {
    if (threadEl.value) threadEl.value.scrollTop = threadEl.value.scrollHeight
  })
}

async function markVisibleRead() {
  if (!activeId.value) return
  const unread = messages.value.filter((m) => !isMine(m) && !m.readByUserIds.includes(me.value))
  if (!unread.length) return
  try {
    await connectApi.markRead(activeId.value, unread.map((m) => m.id))
    for (const m of unread) m.readByUserIds.push(me.value)
    const conv = conversations.value.find((c) => c.id === activeId.value)
    if (conv?.lastMessage && !isMine(conv.lastMessage)) conv.lastMessage.readByUserIds.push(me.value)
  } catch {
    /* read state syncs next visit */
  }
}

async function openConversation(id: string) {
  activeId.value = id
  draft.value = ''
  messages.value = []
  loadingThread.value = true
  teardownSocket()
  try {
    messages.value = await connectApi.messages(id)
    scrollBottom()
    void markVisibleRead()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not open chat.')
  } finally {
    loadingThread.value = false
  }
  socket = useRealtimeSocket(`/v1/realtime/chat/${id}`, (msg) => {
    const kind = String(msg.kind ?? msg.type ?? '')
    if (kind === 'message' && msg.message) {
      const incoming = msg.message as ChatMessage
      if (!messages.value.some((m) => m.id === incoming.id)) {
        messages.value.push(incoming)
        scrollBottom()
      }
      const conv = conversations.value.find((c) => c.id === id)
      if (conv) {
        conv.lastMessage = incoming
        conversations.value.sort((a, b) =>
          (b.lastMessage?.createdAt ?? b.createdAt).localeCompare(a.lastMessage?.createdAt ?? a.createdAt),
        )
      }
      if (!isMine(incoming)) void markVisibleRead()
    } else if (kind === 'read' && msg.userId !== me.value) {
      const ids = new Set((msg.messageIds ?? []) as string[])
      for (const m of messages.value) {
        if (ids.has(m.id) && !m.readByUserIds.includes(String(msg.userId))) {
          m.readByUserIds.push(String(msg.userId))
        }
      }
    } else if (kind === 'typing' && String(msg.userId) !== me.value) {
      typingUsers.value[String(msg.userId)] = String(msg.name ?? 'Someone')
      if (typingTimer) clearTimeout(typingTimer)
      typingTimer = setTimeout(() => {
        typingUsers.value = {}
      }, 4000)
    }
  })
}

function closeThread() {
  activeId.value = null
  messages.value = []
  teardownSocket()
}

async function send() {
  const body = draft.value.trim()
  if (!body || !activeId.value || sending.value) return
  sending.value = true
  try {
    const sent = await connectApi.sendMessage(activeId.value, body)
    draft.value = ''
    if (!messages.value.some((m) => m.id === sent.id)) messages.value.push(sent)
    const conv = conversations.value.find((c) => c.id === activeId.value)
    if (conv) conv.lastMessage = sent
    scrollBottom()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Message not sent.')
  } finally {
    sending.value = false
  }
}

function onTyping() {
  const now = Date.now()
  if (now - typingSentAt < 3000) return
  typingSentAt = now
  socket?.send({ type: 'typing' })
}

async function loadCandidates() {
  try {
    const [friends, contacts] = await Promise.all([
      connectApi.friends().catch(() => [] as Record<string, unknown>[]),
      callsApi.contacts().catch(() => [] as Record<string, unknown>[]),
    ])
    const seen = new Set<string>()
    const out: Array<{ userId: string; name: string; kind: string }> = []
    for (const f of friends) {
      const userId = String(f.userId ?? '')
      if (userId && !seen.has(userId)) {
        seen.add(userId)
        out.push({ userId, name: String(f.name ?? 'Friend'), kind: 'friend' })
      }
    }
    for (const c of contacts) {
      const userId = String(c.userId ?? '')
      if (userId && !seen.has(userId)) {
        seen.add(userId)
        out.push({ userId, name: String(c.name ?? 'Contact'), kind: String(c.kind ?? 'contact') })
      }
    }
    newChatCandidates.value = out
  } catch {
    newChatCandidates.value = []
  }
}

const newChatFiltered = computed(() => {
  const q = newChatSearch.value.trim().toLowerCase()
  if (!q) return newChatCandidates.value
  return newChatCandidates.value.filter((c) => c.name.toLowerCase().includes(q))
})

async function startDirectChat(candidate: { userId: string; name: string }) {
  try {
    const conv = await connectApi.createConversation({
      type: 'direct',
      title: candidate.name,
      participantUserIds: [candidate.userId],
    })
    showNewChat.value = false
    await loadConversations()
    await openConversation(conv.id)
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not start chat.')
  }
}

watch(showNewChat, (open) => {
  if (open) void loadCandidates()
})

onBeforeUnmount(() => {
  teardownSocket()
  if (typingTimer) clearTimeout(typingTimer)
})

void loadConversations()
</script>

<template>
  <div class="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs md:h-[calc(100vh-9rem)]">
    <div class="flex h-full flex-col md:flex-row">
      <!-- Chat list -->
      <section
        class="flex w-full flex-col border-slate-200/80 md:w-[340px] md:shrink-0 md:border-r lg:w-[380px]"
        :class="activeId ? 'hidden md:flex' : 'flex'"
        aria-label="Chat list"
      >
        <div class="flex items-center gap-2 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3">
          <h1 class="flex-1 text-lg font-bold tracking-tight text-slate-900">Chats</h1>
          <button
            type="button"
            class="rounded-full p-2 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-900"
            title="New chat"
            aria-label="New chat"
            @click="showNewChat = true"
          >
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
          </button>
        </div>
        <div class="border-b border-slate-200/80 px-3 py-2">
          <input
            v-model="search"
            class="w-full rounded-full bg-slate-100 px-4 py-1.5 text-sm outline-none placeholder:text-slate-400 focus:bg-slate-200/60"
            placeholder="Search chats"
            aria-label="Search chats"
          />
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto">
          <p v-if="loading" class="px-4 py-8 text-center text-sm text-slate-400">Loading chats…</p>
          <UiEmpty v-else-if="!filtered.length" title="No chats yet" hint="Start a conversation from contacts or friends." />
          <ul v-else class="divide-y divide-slate-100">
            <li v-for="c in filtered" :key="c.id">
              <button
                type="button"
                class="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50"
                :class="c.id === activeId ? 'bg-brand-50/60' : ''"
                @click="openConversation(c.id)"
              >
                <UiAvatar :name="c.title" size="md" />
                <span class="min-w-0 flex-1">
                  <span class="flex items-baseline justify-between gap-2">
                    <span class="truncate text-sm font-semibold text-slate-900">{{ c.title }}</span>
                    <span class="shrink-0 text-[11px]" :class="hasUnread(c) ? 'font-bold text-emerald-600' : 'text-slate-400'">
                      {{ fmtListTime(c.lastMessage?.createdAt ?? c.createdAt) }}
                    </span>
                  </span>
                  <span class="mt-0.5 flex items-center justify-between gap-2">
                    <span class="flex min-w-0 items-center gap-1 text-[13px] text-slate-500">
                      <template v-if="c.lastMessage && c.lastMessage.senderUserId === me">
                        <svg v-if="tickState(c.lastMessage, c.participantUserIds) === 'sent'" class="h-4 w-4 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path stroke-linecap="round" stroke-linejoin="round" d="m5 13 4 4L19 7" /></svg>
                        <svg v-else class="h-4 w-4 shrink-0" :class="tickState(c.lastMessage, c.participantUserIds) === 'read' ? 'text-sky-500' : 'text-slate-400'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path stroke-linecap="round" stroke-linejoin="round" d="m2.5 13 3.5 3.5L12.5 10m0 0L9 13.5 15.5 20 21.5 6.5" /></svg>
                      </template>
                      <span class="truncate">
                        <template v-if="c.lastMessage">
                          <template v-if="c.participantUserIds.length > 2 && c.lastMessage.senderUserId !== me">{{ c.lastMessage.senderName }}: </template>{{ c.lastMessage.body }}
                        </template>
                        <template v-else>No messages yet</template>
                      </span>
                    </span>
                    <span v-if="hasUnread(c)" class="flex h-5 min-w-[1.25rem] shrink-0 items-center justify-center rounded-full bg-emerald-500 px-1.5 text-[11px] font-bold text-white">1</span>
                  </span>
                </span>
              </button>
            </li>
          </ul>
        </div>
      </section>

      <!-- Thread -->
      <section
        class="min-w-0 flex-1 flex-col md:flex"
        :class="activeId ? 'flex' : 'hidden'"
        aria-label="Conversation"
      >
        <template v-if="active">
          <div class="flex items-center gap-2 border-b border-slate-200/80 bg-slate-50/70 px-3 py-2 sm:px-4">
            <button type="button" class="rounded-full p-1.5 text-slate-500 hover:bg-slate-200/70 md:hidden" aria-label="Back to chats" @click="closeThread">
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" /></svg>
            </button>
            <UiAvatar :name="active.title" size="sm" />
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-semibold text-slate-900">{{ active.title }}</p>
              <p class="truncate text-xs text-emerald-600">
                <template v-if="Object.keys(typingUsers).length">{{ Object.values(typingUsers).join(', ') }} typing…</template>
                <template v-else-if="active.participantUserIds.length > 2">{{ active.participantUserIds.length }} members</template>
                <template v-else>{{ active.type === 'club_group' ? 'Club chat' : 'Direct message' }}</template>
              </p>
            </div>
          </div>
          <div ref="threadEl" class="chat-wallpaper min-h-[40vh] flex-1 space-y-1.5 overflow-y-auto px-3 py-4 sm:px-6 md:min-h-0">
            <p v-if="loadingThread" class="py-8 text-center text-sm text-slate-500">Loading messages…</p>
            <template v-else>
              <template v-for="row in threadWithDividers(messages)" :key="row.kind === 'day' ? `day-${row.label}` : row.msg.id">
                <p v-if="row.kind === 'day'" class="py-1 text-center">
                  <span class="inline-block rounded-lg bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-500 shadow-sm">{{ row.label }}</span>
                </p>
                <div v-else class="flex" :class="isMine(row.msg) ? 'justify-end' : 'justify-start'">
                  <div
                    class="max-w-[85%] rounded-2xl px-3 py-1.5 shadow-sm sm:max-w-[70%]"
                    :class="isMine(row.msg) ? 'rounded-br-md bg-[#d9fdd3]' : 'rounded-bl-md bg-white'"
                  >
                    <p v-if="!isMine(row.msg) && active.participantUserIds.length > 2" class="text-xs font-semibold text-brand-700">
                      {{ row.msg.senderName }}
                    </p>
                    <p class="whitespace-pre-wrap break-words text-[14.5px] leading-snug text-slate-900">{{ row.msg.body }}</p>
                    <p class="mt-0.5 flex items-center justify-end gap-1 text-[11px] text-slate-500">
                      {{ fmtTime(row.msg.createdAt) }}
                      <template v-if="isMine(row.msg)">
                        <svg v-if="tickState(row.msg, active.participantUserIds) === 'sent'" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path stroke-linecap="round" stroke-linejoin="round" d="m5 13 4 4L19 7" /></svg>
                        <svg v-else class="h-4 w-4" :class="tickState(row.msg, active.participantUserIds) === 'read' ? 'text-sky-500' : 'text-slate-400'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path stroke-linecap="round" stroke-linejoin="round" d="m2.5 13 3.5 3.5L12.5 10m0 0L9 13.5 15.5 20 21.5 6.5" /></svg>
                      </template>
                    </p>
                  </div>
                </div>
              </template>
            </template>
          </div>
          <form class="flex items-center gap-2 border-t border-slate-200/80 bg-slate-50/70 px-3 py-2.5 sm:px-4" @submit.prevent="send">
            <input
              v-model="draft"
              class="min-w-0 flex-1 rounded-full bg-white px-4 py-2.5 text-sm shadow-sm outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-200"
              placeholder="Type a message"
              maxlength="2000"
              aria-label="Type a message"
              @input="onTyping"
            />
            <button
              type="submit"
              :disabled="!draft.trim() || sending"
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow transition hover:bg-emerald-600 disabled:opacity-40"
              aria-label="Send message"
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 12 3.27 3.13a59.77 59.77 0 0 1 18.45 8.87 59.77 59.77 0 0 1-18.45 8.87L6 12Zm0 0h7.5" /></svg>
            </button>
          </form>
        </template>
        <div v-else class="hidden flex-1 flex-col items-center justify-center gap-2 bg-slate-50/60 px-8 text-center md:flex">
          <p class="text-lg font-semibold text-slate-700">Select a chat to start messaging</p>
          <p class="max-w-sm text-sm text-slate-500">Messages arrive instantly while you are online, and read ticks turn blue when everyone has seen them.</p>
          <UiButton variant="secondary" @click="showNewChat = true">New chat</UiButton>
        </div>
      </section>
    </div>

    <UiModal v-if="showNewChat" title="New chat" @close="showNewChat = false">
      <UiInput :model-value="newChatSearch" placeholder="Search friends and contacts…" @update:model-value="newChatSearch = $event" />
      <ul class="mt-3 max-h-72 space-y-1 overflow-y-auto">
        <li v-for="c in newChatFiltered" :key="c.userId">
          <button type="button" class="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-slate-50" @click="startDirectChat(c)">
            <UiAvatar :name="c.name" size="sm" />
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium">{{ c.name }}</span>
              <span class="block text-xs capitalize text-slate-400">{{ c.kind }}</span>
            </span>
          </button>
        </li>
      </ul>
      <p v-if="!newChatFiltered.length" class="mt-3 text-sm text-slate-400">No matches — add friends first.</p>
    </UiModal>
  </div>
</template>

<style scoped>
.chat-wallpaper {
  background-color: #efeae2;
  background-image: radial-gradient(#d5cfc4 1px, transparent 1px);
  background-size: 22px 22px;
}
</style>
