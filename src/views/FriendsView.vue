<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { connectApi } from '@/api/modules/connect'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiAvatar from '@/components/ui/UiAvatar.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiEmpty from '@/components/ui/UiEmpty.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiModal from '@/components/ui/UiModal.vue'

const router = useRouter()
const ui = useUiStore()

const tab = ref('friends')
const friends = ref<Array<Record<string, unknown>>>([])
const incoming = ref<Array<Record<string, unknown>>>([])
const outgoing = ref<Array<Record<string, unknown>>>([])
const loading = ref(false)
const showAdd = ref(false)
const candidateId = ref('')

async function load() {
  loading.value = true
  try {
    const [f, i, o] = await Promise.all([
      connectApi.friends(),
      connectApi.friendRequests('incoming'),
      connectApi.friendRequests('outgoing'),
    ])
    friends.value = f
    incoming.value = i
    outgoing.value = o
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not load friends.')
  } finally {
    loading.value = false
  }
}

async function requestFriend() {
  const id = candidateId.value.trim()
  if (!id) return
  try {
    await connectApi.friendRequest(id)
    ui.notify('success', 'Friend request sent.')
    showAdd.value = false
    candidateId.value = ''
    void load()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not send request.')
  }
}

async function accept(id: string) {
  try {
    const res = await connectApi.friendAccept(id)
    ui.notify('success', 'You are now friends — say hello!')
    void load()
    if (res.conversationId) void router.push('/communications')
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not accept.')
  }
}

async function reject(id: string) {
  try {
    await connectApi.friendReject(id)
    void load()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not reject.')
  }
}

async function cancel(id: string) {
  try {
    await connectApi.friendCancel(id)
    void load()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not cancel.')
  }
}

async function unfriend(userId: string, name: string) {
  try {
    await connectApi.unfriend(userId)
    ui.notify('info', `${name} removed from friends.`)
    void load()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not remove friend.')
  }
}

void load()
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Friends" subtitle="Learners you have connected with at your school.">
      <template #actions>
        <UiButton variant="primary" @click="showAdd = true">Add friend</UiButton>
      </template>
    </PageHeader>
    <UiTabs
      :model-value="tab"
      :tabs="[
        { id: 'friends', label: `Friends (${friends.length})` },
        { id: 'incoming', label: `Requests (${incoming.length})` },
        { id: 'outgoing', label: `Sent (${outgoing.length})` },
      ]"
      @update:model-value="tab = $event"
    />
    <p v-if="loading" class="py-8 text-center text-sm text-slate-400">Loading…</p>
    <template v-else>
      <UiCard v-if="tab === 'friends'">
        <UiEmpty v-if="!friends.length" title="No friends yet" hint="Send a request with your friend's user ID." />
        <ul v-else class="divide-y divide-slate-100">
          <li v-for="f in friends" :key="String(f.friendshipId)" class="flex items-center gap-3 py-2.5">
            <UiAvatar :name="String(f.name)" size="sm" />
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium">{{ f.name }}</span>
              <span class="block text-xs text-slate-400">Friends since {{ String(f.since ?? '').slice(0, 10) }}</span>
            </span>
            <UiButton variant="ghost" @click="unfriend(String(f.userId), String(f.name))">Remove</UiButton>
          </li>
        </ul>
      </UiCard>
      <UiCard v-if="tab === 'incoming'">
        <UiEmpty v-if="!incoming.length" title="No requests" hint="Incoming friend requests appear here." />
        <ul v-else class="divide-y divide-slate-100">
          <li v-for="r in incoming" :key="String(r.id)" class="flex items-center gap-3 py-2.5">
            <UiAvatar :name="String(r.requesterName)" size="sm" />
            <span class="min-w-0 flex-1 truncate text-sm font-medium">{{ r.requesterName }}</span>
            <UiButton variant="primary" @click="accept(String(r.id))">Accept</UiButton>
            <UiButton variant="ghost" @click="reject(String(r.id))">Ignore</UiButton>
          </li>
        </ul>
      </UiCard>
      <UiCard v-if="tab === 'outgoing'">
        <UiEmpty v-if="!outgoing.length" title="Nothing sent" hint="Requests you send appear here until answered." />
        <ul v-else class="divide-y divide-slate-100">
          <li v-for="r in outgoing" :key="String(r.id)" class="flex items-center gap-3 py-2.5">
            <UiAvatar :name="String(r.addresseeName)" size="sm" />
            <span class="min-w-0 flex-1 truncate text-sm font-medium">{{ r.addresseeName }}</span>
            <UiButton variant="ghost" @click="cancel(String(r.id))">Cancel</UiButton>
          </li>
        </ul>
      </UiCard>
    </template>
    <UiModal v-if="showAdd" title="Add friend" @close="showAdd = false">
      <UiInput
        :model-value="candidateId"
        label="Friend's user ID"
        placeholder="e.g. usr_…"
        @update:model-value="candidateId = $event"
      />
      <p class="mt-2 text-xs text-slate-500">Ask your friend for the ID shown on their profile page.</p>
      <template #footer>
        <UiButton variant="ghost" @click="showAdd = false">Cancel</UiButton>
        <UiButton variant="primary" @click="requestFriend">Send request</UiButton>
      </template>
    </UiModal>
  </div>
</template>
