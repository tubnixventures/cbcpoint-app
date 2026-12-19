<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { connectApi } from '@/api/modules/connect'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiEmpty from '@/components/ui/UiEmpty.vue'

const router = useRouter()
const auth = useAuthStore()
const ui = useUiStore()

const rooms = ref<Array<Record<string, unknown>>>([])
const loading = ref(false)
const showCreate = ref(false)
const form = ref({ motion: '', format: 'custom', floorMode: 'controlled' })

async function load() {
  loading.value = true
  try {
    rooms.value = await connectApi.debates()
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not load debates.')
  } finally {
    loading.value = false
  }
}

async function create() {
  if (form.value.motion.trim().length < 8) {
    ui.notify('error', 'Write the motion first (at least 8 characters).')
    return
  }
  try {
    const room = await connectApi.createDebate({
      motion: form.value.motion.trim(),
      format: form.value.format,
      floorMode: form.value.floorMode,
      panel: [{ userId: auth.context?.userId, role: 'speaker' }],
    })
    ui.notify('success', 'Debate room created — add the panel next.')
    showCreate.value = false
    form.value = { motion: '', format: 'custom', floorMode: 'controlled' }
    void load()
    void router.push(`/debates/${room.id}`)
  } catch (err) {
    ui.notify('error', err instanceof Error ? err.message : 'Could not create debate.')
  }
}

void load()
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Live Debates" subtitle="4 active panelists, speaker-controlled floor, everyone else spectates.">
      <template #actions>
        <UiButton variant="primary" @click="showCreate = true">New debate</UiButton>
      </template>
    </PageHeader>
    <p v-if="loading" class="py-8 text-center text-sm text-slate-400">Loading…</p>
    <UiEmpty v-else-if="!rooms.length" title="No debates yet" hint="Create the first motion for your school." />
    <div v-else class="grid gap-3 md:grid-cols-2">
      <UiCard v-for="room in rooms" :key="String(room.id)" :title="String(room.motion)">
        <template #actions>
          <UiBadge :tone="room.status === 'live' ? 'green' : room.status === 'ended' ? 'slate' : 'amber'">
            {{ room.status }}
          </UiBadge>
        </template>
        <p class="text-xs capitalize text-slate-500">
          {{ room.format }} · {{ room.floorMode }} floor · {{ (room.panel as unknown[]).length }}/4 panel ·
          {{ room.spectatorCount }} watching
        </p>
        <div class="mt-3">
          <UiButton variant="secondary" @click="router.push(`/debates/${room.id}`)">
            {{ room.status === 'live' ? 'Watch / join' : room.status === 'lobby' ? 'Open lobby' : 'View result' }}
          </UiButton>
        </div>
      </UiCard>
    </div>
    <UiModal v-if="showCreate" title="New debate" @close="showCreate = false">
      <div class="grid gap-3">
        <UiInput label="Motion" :model-value="form.motion" placeholder="This house believes…"
          @update:model-value="form.motion = $event" />
        <UiSelect
          label="Format" :model-value="form.format"
          :options="[{ value: 'parliamentary', label: 'Parliamentary' }, { value: 'world_schools', label: 'World Schools' }, { value: 'custom', label: 'Custom' }]"
          @update:model-value="form.format = $event"
        />
        <UiSelect
          label="Floor" :model-value="form.floorMode"
          :options="[{ value: 'controlled', label: 'Controlled — speaker grants the floor' }, { value: 'open', label: 'Open — sides argue together' }]"
          @update:model-value="form.floorMode = $event"
        />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showCreate = false">Cancel</UiButton>
        <UiButton variant="primary" @click="create">Create</UiButton>
      </template>
    </UiModal>
  </div>
</template>
