import { apiFetch } from '../client'

export interface ChatMessage {
  id: string
  conversationId: string
  senderUserId: string
  senderName: string
  body: string
  readByUserIds: string[]
  createdAt: string
}

export interface Conversation {
  id: string
  type: string
  title: string
  participantUserIds: string[]
  isModerated: boolean
  createdAt: string
  lastMessage?: ChatMessage | null
}

/** Realtime chat, friends, clubs, live debates. */
export const connectApi = {
  conversations: (query?: Record<string, string>) =>
    apiFetch<Conversation[]>('/v1/communications/conversations', { query }),
  createConversation: (body: Record<string, unknown>) =>
    apiFetch<Conversation>('/v1/communications/conversations', { method: 'POST', body }),
  messages: (conversationId: string, query?: Record<string, string>) =>
    apiFetch<ChatMessage[]>(`/v1/communications/conversations/${conversationId}/messages`, { query }),
  sendMessage: (conversationId: string, body: string) =>
    apiFetch<ChatMessage>(`/v1/communications/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: { body },
    }),
  markRead: (conversationId: string, messageIds: string[]) =>
    apiFetch<{ marked: number }>(`/v1/communications/conversations/${conversationId}/read`, {
      method: 'POST',
      body: { messageIds },
    }),

  // Friends
  friendRequest: (addresseeUserId: string) =>
    apiFetch<Record<string, unknown>>('/v1/friends/requests', { method: 'POST', body: { addresseeUserId } }),
  friendRequests: (direction: 'incoming' | 'outgoing') =>
    apiFetch<Record<string, unknown>[]>('/v1/friends/requests', { query: { direction } }),
  friendAccept: (requestId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/friends/requests/${requestId}/accept`, { method: 'POST' }),
  friendReject: (requestId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/friends/requests/${requestId}/reject`, { method: 'POST' }),
  friendCancel: (requestId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/friends/requests/${requestId}/cancel`, { method: 'POST' }),
  friends: () => apiFetch<Record<string, unknown>[]>('/v1/friends'),
  friendStatus: (userId: string) =>
    apiFetch<{ status: string; requestId?: string; friendshipId?: string }>(`/v1/friends/status/${userId}`),
  unfriend: (userId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/friends/${userId}`, { method: 'DELETE' }),

  // Clubs
  clubs: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/cocurricular/clubs', { query }),
  createClub: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/cocurricular/clubs', { method: 'POST', body }),
  clubMembers: (clubId: string) =>
    apiFetch<Record<string, unknown>[]>(`/v1/cocurricular/clubs/${clubId}/members`),
  clubJoin: (clubId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/cocurricular/clubs/${clubId}/join`, { method: 'POST' }),
  clubLeave: (clubId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/cocurricular/clubs/${clubId}/leave`, { method: 'POST' }),
  clubApprove: (clubId: string, membershipId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/cocurricular/clubs/${clubId}/members/${membershipId}/approve`, { method: 'POST' }),
  clubReject: (clubId: string, membershipId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/cocurricular/clubs/${clubId}/members/${membershipId}/reject`, { method: 'POST' }),
  clubConferences: (clubId: string) =>
    apiFetch<Record<string, unknown>[]>(`/v1/cocurricular/clubs/${clubId}/conferences`),
  scheduleConference: (clubId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/cocurricular/clubs/${clubId}/conferences`, { method: 'POST', body }),
  updateConference: (conferenceId: string, status: string) =>
    apiFetch<Record<string, unknown>>(`/v1/cocurricular/conferences/${conferenceId}`, {
      method: 'PATCH',
      body: { status },
    }),

  // Live debates
  debates: () => apiFetch<Record<string, unknown>[]>('/v1/live-debates'),
  createDebate: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/live-debates', { method: 'POST', body }),
  debate: (roomId: string) => apiFetch<Record<string, unknown>>(`/v1/live-debates/${roomId}`),
  debateSeat: (roomId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/live-debates/${roomId}/panel`, { method: 'POST', body }),
  debateUnseat: (roomId: string, userId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/live-debates/${roomId}/panel/${userId}`, { method: 'DELETE' }),
  debateFloor: (roomId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/live-debates/${roomId}/floor`, { method: 'POST', body }),
  debateMute: (roomId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/live-debates/${roomId}/mute`, { method: 'POST', body }),
  debateStart: (roomId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/live-debates/${roomId}/start`, { method: 'POST' }),
  debateEnd: (roomId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/live-debates/${roomId}/end`, { method: 'POST', body }),
  debateJoin: (roomId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/live-debates/${roomId}/join`, { method: 'POST' }),
  sfuSession: (roomId: string, direction: 'publish' | 'subscribe') =>
    apiFetch<{ sessionId: string; direction: string }>(`/v1/live-debates/${roomId}/sfu/session`, {
      method: 'POST',
      body: { direction },
    }),
  sfuPublish: (roomId: string, body: Record<string, unknown>) =>
    apiFetch<{ answerSdp: string }>(`/v1/live-debates/${roomId}/sfu/publish`, { method: 'POST', body }),
  sfuSubscribe: (roomId: string, body: Record<string, unknown>) =>
    apiFetch<{ answerSdp: string }>(`/v1/live-debates/${roomId}/sfu/subscribe`, { method: 'POST', body }),
  sfuRenegotiate: (roomId: string, body: Record<string, unknown>) =>
    apiFetch<{ answerSdp: string }>(`/v1/live-debates/${roomId}/sfu/renegotiate`, { method: 'POST', body }),
  sfuClose: (roomId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/v1/live-debates/${roomId}/sfu/close`, { method: 'POST', body }),
}

/** Contacts, P2P calls, presence, push. */
export const callsApi = {
  contacts: () => apiFetch<Record<string, unknown>[]>('/v1/calls/contacts'),
  ice: () => apiFetch<{ iceServers: RTCIceServer[]; source: string }>('/v1/calls/ice'),
  heartbeat: () => apiFetch<Record<string, unknown>>('/v1/calls/heartbeat', { method: 'POST' }),
  presence: (userIds: string[]) =>
    apiFetch<Record<string, boolean>>('/v1/calls/presence', { query: { userIds: userIds.join(',') } }),
  start: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/calls', { method: 'POST', body }),
  detail: (callId: string) => apiFetch<Record<string, unknown>>(`/v1/calls/${callId}`),
  history: (query?: Record<string, string>) =>
    apiFetch<Record<string, unknown>[]>('/v1/calls', { query }),
  answer: (callId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/calls/${callId}/answer`, { method: 'POST' }),
  decline: (callId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/calls/${callId}/decline`, { method: 'POST' }),
  cancel: (callId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/calls/${callId}/cancel`, { method: 'POST' }),
  end: (callId: string) =>
    apiFetch<Record<string, unknown>>(`/v1/calls/${callId}/end`, { method: 'POST' }),
  vapidKey: () => apiFetch<{ publicKey: string }>('/v1/push/vapid-public-key'),
  savePushSubscription: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/v1/push/subscriptions', { method: 'POST', body }),
  deletePushSubscription: (endpoint: string) =>
    apiFetch<Record<string, unknown>>('/v1/push/subscriptions', { method: 'DELETE', query: { endpoint } }),
}
