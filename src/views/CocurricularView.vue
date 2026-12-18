<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { campusApi } from '@/api/modules/campus'
import { useResource, cell } from '@/composables/useResource'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiModal from '@/components/ui/UiModal.vue'

const auth = useAuthStore()
const ui = useUiStore()
const canManage = computed(() => auth.can('cocurricular.manage'))
const tab = ref('events')
const q = ref('')

const clubs = useResource(() => campusApi.clubs(q.value ? { q: q.value } : undefined))
const events = useResource(() => campusApi.clubEvents())
const elections = useResource(() => campusApi.elections())

const showModal = ref(false)
const editing = ref<Record<string, unknown> | null>(null)
const saving = ref(false)
const form = reactive({ title: '', eventType: 'competition', level: 'school', eventDate: '', venue: '' })

function reloadAll() {
  void clubs.reload()
  void events.reload()
  void elections.reload()
}

function openCreate() {
  editing.value = null
  form.title = ''
  form.eventType = 'competition'
  form.level = 'school'
  form.eventDate = ''
  form.venue = ''
  showModal.value = true
}
function openEdit(row: Record<string, unknown>) {
  editing.value = row
  form.title = String(row.title ?? '')
  form.eventType = String(row.eventType ?? 'competition')
  form.level = String(row.level ?? 'school')
  form.eventDate = String(row.eventDate ?? '').slice(0, 10)
  form.venue = String(row.venue ?? '')
  showModal.value = true
}

async function save() {
  if (form.title.trim().length < 3 || !form.eventDate || form.venue.trim().length < 2) {
    ui.notify('error', 'Give the event a title, date, and venue.')
    return
  }
  saving.value = true
  try {
    const body = {
      title: form.title.trim(),
      eventType: form.eventType,
      level: form.level,
      eventDate: form.eventDate,
      venue: form.venue.trim(),
    }
    if (editing.value) await campusApi.updateClubEvent(String(editing.value.id), body)
    else await campusApi.createClubEvent(body)
    ui.notify('success', editing.value ? 'Event updated.' : 'Event scheduled.')
    showModal.value = false
    void events.reload()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    saving.value = false
  }
}

async function remove(row: Record<string, unknown>) {
  if (!confirm(`Delete "${String(row.title)}"?`)) return
  try {
    await campusApi.deleteClubEvent(String(row.id))
    ui.notify('success', 'Event deleted.')
    void events.reload()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  }
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Co-curricular" subtitle="Clubs, scheduled events with dates and venues, and student elections.">
      <template v-if="canManage && tab === 'events'" #actions>
        <UiButton variant="primary" @click="openCreate">Schedule event</UiButton>
      </template>
    </PageHeader>
    <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <UiTabs v-model="tab" :tabs="[
        { id: 'events', label: 'Events & schedules' },
        { id: 'clubs', label: 'Clubs' },
        { id: 'elections', label: 'Elections' },
      ]" />
      <div v-if="tab === 'clubs'" class="w-full min-w-0 sm:max-w-sm">
        <SearchBar v-model="q" placeholder="Search clubs or categories…" :loading="clubs.loading.value"
          @search="clubs.reload()" @clear="clubs.reload()" />
      </div>
    </div>
    <UiCard v-if="tab === 'events'">
      <UiTable
        :columns="[
          { key: 'eventDate', label: 'Date' },
          { key: 'title', label: 'Event' },
          { key: 'eventType', label: 'Type' },
          { key: 'level', label: 'Level' },
          { key: 'venue', label: 'Venue' },
          ...(canManage ? [{ key: '__actions', label: '' }] : []),
        ]"
        :rows="events.data.value ?? []" :loading="events.loading.value" :error="events.error.value"
        empty-text="No events scheduled yet." @retry="events.reload()">
        <template #cell-eventDate="{ value }">{{ String(value ?? '').slice(0, 10) }}</template>
        <template #cell-level="{ value }">
          <UiBadge tone="blue">{{ value }}</UiBadge>
        </template>
        <template v-if="canManage" #cell-__actions="{ row }">
          <span class="flex gap-2">
            <UiButton variant="secondary" class="!px-2.5 !py-1 !text-xs" @click="openEdit(row)">Edit</UiButton>
            <UiButton variant="danger" class="!px-2.5 !py-1 !text-xs" @click="remove(row)">Delete</UiButton>
          </span>
        </template>
      </UiTable>
    </UiCard>
    <UiCard v-if="tab === 'clubs'">
      <UiTable :columns="[{ key: 'name', label: 'Club' }, { key: 'category', label: 'Category' }, { key: 'maxMembers', label: 'Capacity' }, { key: 'meetingSchedule', label: 'Meets' }]"
        :rows="clubs.data.value ?? []" :loading="clubs.loading.value" :error="clubs.error.value" empty-text="No clubs yet."
        @retry="reloadAll" />
    </UiCard>
    <UiCard v-if="tab === 'elections'">
      <UiTable :columns="[{ key: 'title', label: 'Election' }, { key: 'status', label: 'Status' }, { key: 'startsAt', label: 'Starts' }, { key: 'endsAt', label: 'Ends' }]"
        :rows="elections.data.value ?? []" :loading="elections.loading.value" :error="elections.error.value" empty-text="No elections yet."
        @retry="elections.reload()">
        <template #cell-status="{ value }">
          <UiBadge :tone="value === 'open' ? 'green' : 'slate'">{{ value }}</UiBadge>
        </template>
        <template #cell-startsAt="{ row }">{{ cell(row, 'startsAt').slice(0, 10) }}</template>
        <template #cell-endsAt="{ row }">{{ cell(row, 'endsAt').slice(0, 10) }}</template>
      </UiTable>
    </UiCard>

    <UiModal v-if="showModal" :title="editing ? 'Edit event' : 'Schedule event'" @close="showModal = false">
      <div class="grid gap-3 sm:grid-cols-2">
        <div class="sm:col-span-2">
          <UiInput label="Title" :model-value="form.title" required @update:model-value="form.title = $event" />
        </div>
        <UiSelect label="Type" :model-value="form.eventType"
          :options="['competition', 'exhibition', 'tournament', 'music_festival', 'community_service'].map((t) => ({ value: t, label: t.replaceAll('_', ' ') }))"
          @update:model-value="form.eventType = $event" />
        <UiSelect label="Level" :model-value="form.level"
          :options="['school', 'sub_county', 'county', 'regional', 'national'].map((t) => ({ value: t, label: t.replaceAll('_', ' ') }))"
          @update:model-value="form.level = $event" />
        <UiInput label="Date" :model-value="form.eventDate" type="date" required @update:model-value="form.eventDate = $event" />
        <UiInput label="Venue" :model-value="form.venue" required @update:model-value="form.venue = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showModal = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="saving" @click="save">{{ editing ? 'Save changes' : 'Schedule event' }}</UiButton>
      </template>
    </UiModal>
  </div>
</template>
