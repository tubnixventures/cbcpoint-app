import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { callsApi, connectApi, type ChatMessage, type Conversation } from '@/api/modules/connect'
import { createRealtimeSocket, type RealtimeSocket } from '@/composables/useRealtimeSocket'
import { useAuthStore } from '@/stores/auth'

export interface ChatCandidate {
  userId: string
  name: string
  kind: string
}

/**
 * Conversations, cached threads, unread counts, and the active thread socket.
 * Threads stay cached across navigation; only the socket follows the open view.
 */
export const useChatStore = defineStore('chat', () => {
  const auth = useAuthStore()

  const conversations = ref<Conversation[]>([])
  const inboxLoaded = ref(false)
  const inboxLoading = ref(false)
  const threads = ref<Record<string, ChatMessage[]>>({})
  const activeId = ref<string | null>(null)
  const loadingThread = ref(false)
  const sending = ref(false)
  const typingUsers = ref<Record<string, string>>({})
  const candidates = ref<ChatCandidate[]>([])
  const candidatesLoaded = ref(false)
  const error = ref<string | null>(null)

  const me = computed(() => auth.context?.userId ?? '')
  const active = computed(() => conversations.value.find((c) => c.id === activeId.value) ?? null)
  const messages = computed(() => (activeId.value ? (threads.value[activeId.value] ?? []) : []))

  function hasUnread(c: Conversation): boolean {
    const last = c.lastMessage
    return Boolean(last && last.senderUserId !== me.value && !last.readByUserIds.includes(me.value))
  }

  const unreadTotal = computed(() => conversations.value.filter(hasUnread).length)

  let socket: RealtimeSocket | null = null
  let socketFor: string | null = null
  let typingTimer: ReturnType<typeof setTimeout> | null = null
  let typingSentAt = 0

  function sortInbox() {
    conversations.value.sort((a, b) =>
      (b.lastMessage?.createdAt ?? b.createdAt).localeCompare(a.lastMessage?.createdAt ?? a.createdAt),
    )
  }

  function applyIncoming(conversationId: string, incoming: ChatMessage) {
    const thread = threads.value[conversationId] ?? []
    if (!thread.some((m) => m.id === incoming.id)) {
      threads.value[conversationId] = [...thread, incoming]
    }
    const conv = conversations.value.find((c) => c.id === conversationId)
    if (conv) {
      conv.lastMessage = incoming
      sortInbox()
    }
  }

  function teardownSocket() {
    socket?.disconnect()
    socket = null
    socketFor = null
    typingUsers.value = {}
    if (typingTimer) clearTimeout(typingTimer)
    typingTimer = null
  }

  async function refreshInbox(): Promise<void> {
    if (inboxLoading.value) return
    inboxLoading.value = true
    error.value = null
    try {
      conversations.value = await connectApi.conversations()
      sortInbox()
      inboxLoaded.value = true
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Could not load chats.'
      throw err
    } finally {
      inboxLoading.value = false
    }
  }

  async function ensureInbox(): Promise<void> {
    if (inboxLoaded.value) return
    try {
      await refreshInbox()
    } catch {
      /* badges stay empty until the inbox loads */
    }
  }

  async function markVisibleRead(): Promise<void> {
    if (!activeId.value) return
    const thread = threads.value[activeId.value] ?? []
    const unread = thread.filter((m) => m.senderUserId !== me.value && !m.readByUserIds.includes(me.value))
    if (!unread.length) return
    try {
      await connectApi.markRead(activeId.value, unread.map((m) => m.id))
      for (const m of unread) m.readByUserIds.push(me.value)
      const conv = conversations.value.find((c) => c.id === activeId.value)
      if (conv?.lastMessage && conv.lastMessage.senderUserId !== me.value) {
        conv.lastMessage.readByUserIds.push(me.value)
      }
    } catch {
      /* read state syncs next visit */
    }
  }

  function attachSocket(conversationId: string) {
    if (socketFor === conversationId && socket) return
    teardownSocket()
    socketFor = conversationId
    socket = createRealtimeSocket(
      `/v1/realtime/chat/${conversationId}`,
      (msg) => {
        const kind = String(msg.kind ?? msg.type ?? '')
        if (kind === 'message' && msg.message) {
          const incoming = msg.message as ChatMessage
          applyIncoming(conversationId, incoming)
          if (incoming.senderUserId !== me.value && activeId.value === conversationId) {
            void markVisibleRead()
          }
        } else if (kind === 'read' && String(msg.userId) !== me.value) {
          const ids = new Set((msg.messageIds ?? []) as string[])
          for (const m of threads.value[conversationId] ?? []) {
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
      },
      { channel: 'chat' },
    )
  }

  async function openConversation(id: string): Promise<void> {
    activeId.value = id
    typingUsers.value = {}
    if (!threads.value[id]) {
      loadingThread.value = true
      try {
        threads.value[id] = await connectApi.messages(id)
      } catch (err) {
        error.value = err instanceof Error ? err.message : 'Could not open chat.'
        throw err
      } finally {
        loadingThread.value = false
      }
    } else {
      // Cached thread renders instantly; quietly catch up in the background.
      connectApi
        .messages(id)
        .then((fresh) => {
          threads.value[id] = fresh
        })
        .catch(() => {})
    }
    attachSocket(id)
    void markVisibleRead()
  }

  function closeThread() {
    activeId.value = null
    teardownSocket()
  }

  /** View unmounted: leave the room socket but keep the cached thread + selection. */
  function suspendThread() {
    teardownSocket()
  }

  /** View remounted: rejoin the room and quietly catch the thread up. */
  function resumeThread() {
    const id = activeId.value
    if (!id) return
    attachSocket(id)
    connectApi
      .messages(id)
      .then((fresh) => {
        threads.value[id] = fresh
      })
      .catch(() => {})
    void markVisibleRead()
  }

  async function send(body: string): Promise<ChatMessage> {
    const id = activeId.value
    if (!id) throw new Error('No open conversation')
    sending.value = true
    try {
      const sent = await connectApi.sendMessage(id, body)
      applyIncoming(id, sent)
      return sent
    } finally {
      sending.value = false
    }
  }

  function sendTyping() {
    const now = Date.now()
    if (now - typingSentAt < 3000) return
    typingSentAt = now
    socket?.send({ type: 'typing' })
  }

  async function loadCandidates(force = false): Promise<void> {
    if (candidatesLoaded.value && !force) return
    try {
      const [friends, contacts] = await Promise.all([
        connectApi.friends().catch(() => [] as Record<string, unknown>[]),
        callsApi.contacts().catch(() => [] as Record<string, unknown>[]),
      ])
      const seen = new Set<string>()
      const out: ChatCandidate[] = []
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
      candidates.value = out
      candidatesLoaded.value = true
    } catch {
      candidates.value = []
    }
  }

  async function startDirectChat(candidate: { userId: string; name: string }): Promise<Conversation> {
    const conv = await connectApi.createConversation({
      type: 'direct',
      title: candidate.name,
      participantUserIds: [candidate.userId],
    })
    try {
      await refreshInbox()
    } catch {
      conversations.value.unshift(conv)
    }
    await openConversation(conv.id)
    return conv
  }

  function $reset() {
    teardownSocket()
    conversations.value = []
    inboxLoaded.value = false
    inboxLoading.value = false
    threads.value = {}
    activeId.value = null
    loadingThread.value = false
    sending.value = false
    typingUsers.value = {}
    candidates.value = []
    candidatesLoaded.value = false
    error.value = null
  }

  return {
    conversations,
    inboxLoaded,
    inboxLoading,
    activeId,
    active,
    messages,
    loadingThread,
    sending,
    typingUsers,
    candidates,
    error,
    me,
    unreadTotal,
    hasUnread,
    ensureInbox,
    refreshInbox,
    openConversation,
    closeThread,
    send,
    sendTyping,
    markVisibleRead,
    loadCandidates,
    startDirectChat,
    $reset,
  }
})
