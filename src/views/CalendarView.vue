<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { calendarApi, type CalendarEventItem } from '@/api/modules/calendar'
import { useResource } from '@/composables/useResource'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiAlert from '@/components/ui/UiAlert.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'

const auth = useAuthStore()
const ui = useUiStore()
const canManage = computed(() => auth.can('calendar.manage'))

const TYPES = [
  { value: 'term', label: 'Term' },
  { value: 'holiday', label: 'Holiday' },
  { value: 'exam', label: 'Exams' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'function', label: 'Function' },
  { value: 'sports', label: 'Sports' },
  { value: 'deadline', label: 'Deadline' },
  { value: 'other', label: 'Other' },
]
const TYPE_TONE: Record<string, 'green' | 'amber' | 'red' | 'slate' | 'blue'> = {
  term: 'blue',
  holiday: 'green',
  exam: 'red',
  meeting: 'slate',
  function: 'amber',
  sports: 'green',
  deadline: 'red',
  other: 'slate',
}

const cursor = ref(firstOfMonth(new Date()))
const typeFilter = ref('')
function firstOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}
function monthRange() {
  const start = new Date(cursor.value.getFullYear(), cursor.value.getMonth(), 1)
  const end = new Date(cursor.value.getFullYear(), cursor.value.getMonth() + 1, 0, 23, 59, 59)
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) }
}

const list = useResource<CalendarEventItem[]>(async () => {
  const { from, to } = monthRange()
  return calendarApi.events({ from, to, ...(typeFilter.value ? { eventType: typeFilter.value } : {}) })
})

const monthLabel = computed(() =>
  cursor.value.toLocaleDateString('en-KE', { month: 'long', year: 'numeric' }),
)
const weeks = computed(() => {
  const year = cursor.value.getFullYear()
  const month = cursor.value.getMonth()
  const firstDow = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: Array<{ day: number | null; date: string | null }> = []
  for (let i = 0; i < firstDow; i++) cells.push({ day: null, date: null })
  for (let d = 1; d <= daysInMonth; d++) {
    const m = String(month + 1).padStart(2, '0')
    cells.push({ day: d, date: `${year}-${m}-${String(d).padStart(2, '0')}` })
  }
  while (cells.length % 7 !== 0) cells.push({ day: null, date: null })
  const rows: typeof cells[] = []
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7))
  return rows
})
function eventsOn(date: string | null): CalendarEventItem[] {
  if (!date) return []
  return (list.data.value ?? []).filter((e) => {
    const start = e.startsAt.slice(0, 10)
    const end = (e.endsAt ?? e.startsAt).slice(0, 10)
    return start <= date && date <= end
  })
}
const selectedDay = ref<string | null>(null)
const dayEvents = computed(() => eventsOn(selectedDay.value))

const showModal = ref(false)
const editing = ref<CalendarEventItem | null>(null)
const saving = ref(false)
const form = reactive({
  title: '',
  description: '',
  eventType: 'function',
  startsAt: '',
  endsAt: '',
  allDay: false,
  audience: ['staff', 'parents', 'students'] as string[],
  location: '',
})

function openCreate(date?: string | null) {
  editing.value = null
  form.title = ''
  form.description = ''
  form.eventType = 'function'
  form.startsAt = date ? `${date}T08:00` : ''
  form.endsAt = ''
  form.allDay = false
  form.audience = ['staff', 'parents', 'students']
  form.location = ''
  showModal.value = true
}
function openEdit(ev: CalendarEventItem) {
  editing.value = ev
  form.title = ev.title
  form.description = ev.description ?? ''
  form.eventType = ev.eventType
  form.startsAt = ev.startsAt.length > 16 ? ev.startsAt.slice(0, 16) : ev.startsAt
  form.endsAt = ev.endsAt ? ev.endsAt.slice(0, 16) : ''
  form.allDay = ev.allDay
  form.audience = [...ev.audience]
  form.location = ev.location ?? ''
  showModal.value = true
}
function toggleAudience(key: string, on: boolean) {
  const next = new Set(form.audience)
  if (on) next.add(key)
  else next.delete(key)
  form.audience = Array.from(next)
}

async function save() {
  if (form.title.trim().length < 3 || !form.startsAt) {
    ui.notify('error', 'Give the event a title and start date.')
    return
  }
  if (!form.audience.length) {
    ui.notify('error', 'Choose at least one audience.')
    return
  }
  saving.value = true
  try {
    const body: Record<string, unknown> = {
      title: form.title.trim(),
      eventType: form.eventType,
      startsAt: form.allDay ? form.startsAt.slice(0, 10) : form.startsAt,
      allDay: form.allDay,
      audience: form.audience,
    }
    if (form.description.trim()) body.description = form.description.trim()
    if (form.endsAt) body.endsAt = form.allDay ? form.endsAt.slice(0, 10) : form.endsAt
    if (form.location.trim()) body.location = form.location.trim()
    if (editing.value) await calendarApi.update(editing.value.id, body)
    else await calendarApi.create(body)
    ui.notify('success', editing.value ? 'Event updated.' : 'Event created.')
    showModal.value = false
    void list.reload()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    saving.value = false
  }
}

async function remove(ev: CalendarEventItem) {
  if (!confirm(`Delete "${ev.title}"?`)) return
  try {
    await calendarApi.remove(ev.id)
    ui.notify('success', 'Event deleted.')
    void list.reload()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  }
}

function shiftMonth(delta: number) {
  cursor.value = new Date(cursor.value.getFullYear(), cursor.value.getMonth() + delta, 1)
  selectedDay.value = null
}
watch([cursor, typeFilter], () => void list.reload())
</script>

<template>
  <div>
    <PageHeader title="School calendar" subtitle="Terms, holidays, exams, and functions — visible by audience.">
      <template v-if="canManage" #actions>
        <UiButton variant="primary" @click="openCreate(selectedDay)">Add event</UiButton>
      </template>
    </PageHeader>
    <div class="grid gap-4 lg:grid-cols-[1fr_320px]">
      <UiCard>
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <UiButton variant="secondary" @click="shiftMonth(-1)">←</UiButton>
            <strong class="min-w-36 text-center">{{ monthLabel }}</strong>
            <UiButton variant="secondary" @click="shiftMonth(1)">→</UiButton>
          </div>
          <UiSelect :model-value="typeFilter" class="!w-44"
            :options="[{ value: '', label: 'All types' }, ...TYPES]" @update:model-value="typeFilter = $event" />
        </div>
        <UiSkeleton v-if="list.loading.value" :lines="6" />
        <UiAlert v-else-if="list.error.value" tone="error">{{ list.error.value }}</UiAlert>
        <div v-else class="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-400">
          <span v-for="d in ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']" :key="d" class="py-1">{{ d }}</span>
        </div>
        <div v-if="!list.loading.value && !list.error.value" class="grid grid-cols-7 gap-1">
          <template v-for="(week, wi) in weeks" :key="wi">
            <button v-for="(c, ci) in week" :key="`${wi}-${ci}`" type="button"
              :disabled="!c.day"
              class="min-h-14 rounded-lg border p-1 text-left align-top transition sm:min-h-20"
              :class="[
                !c.day ? 'border-transparent' : 'border-slate-200 hover:border-brand-400 hover:bg-brand-50/50',
                selectedDay === c.date ? '!border-brand-500 !bg-brand-50' : '',
              ]"
              @click="selectedDay = c.date">
              <span v-if="c.day" class="text-xs font-bold text-slate-700">{{ c.day }}</span>
              <span class="mt-0.5 hidden flex-col gap-0.5 sm:flex">
                <span v-for="ev in eventsOn(c.date).slice(0, 3)" :key="ev.id"
                  class="truncate rounded bg-brand-100 px-1 py-px text-[10px] font-medium text-brand-800">
                  {{ ev.title }}
                </span>
                <span v-if="eventsOn(c.date).length > 3" class="text-[10px] text-slate-400">
                  +{{ eventsOn(c.date).length - 3 }} more
                </span>
              </span>
              <span v-if="c.day && eventsOn(c.date).length" class="mt-0.5 flex gap-0.5 sm:hidden">
                <span v-for="ev in eventsOn(c.date).slice(0, 3)" :key="ev.id" class="h-1.5 w-1.5 rounded-full bg-brand-500" />
              </span>
            </button>
          </template>
        </div>
      </UiCard>
      <UiCard :title="selectedDay ? `Events · ${selectedDay}` : 'Upcoming'" subtitle="Tap a day to inspect it.">
        <ul v-if="(selectedDay ? dayEvents : (list.data.value ?? []).slice(0, 8)).length" class="space-y-2">
          <li v-for="ev in (selectedDay ? dayEvents : (list.data.value ?? []).slice(0, 8))" :key="ev.id"
            class="rounded-xl border border-slate-200 p-3">
            <div class="flex items-center justify-between gap-2">
              <strong class="text-sm">{{ ev.title }}</strong>
              <UiBadge :tone="TYPE_TONE[ev.eventType] ?? 'slate'">{{ ev.eventType }}</UiBadge>
            </div>
            <p class="mt-1 text-xs text-slate-500">
              {{ ev.startsAt.slice(0, 16).replace('T', ' ') }}<span v-if="ev.endsAt"> → {{ ev.endsAt.slice(0, 16).replace('T', ' ') }}</span>
              <span v-if="ev.location"> · {{ ev.location }}</span>
            </p>
            <p v-if="ev.description" class="mt-1 text-sm text-slate-600">{{ ev.description }}</p>
            <div v-if="canManage" class="mt-2 flex gap-2">
              <UiButton variant="secondary" class="!px-2.5 !py-1 !text-xs" @click="openEdit(ev)">Edit</UiButton>
              <UiButton variant="danger" class="!px-2.5 !py-1 !text-xs" @click="remove(ev)">Delete</UiButton>
            </div>
          </li>
        </ul>
        <p v-else class="py-6 text-center text-sm text-slate-400">No events here yet.</p>
      </UiCard>
    </div>

    <UiModal v-if="showModal" :title="editing ? 'Edit event' : 'New event'" @close="showModal = false">
      <div class="grid gap-3">
        <UiInput label="Title" :model-value="form.title" required @update:model-value="form.title = $event" />
        <div class="grid gap-3 sm:grid-cols-2">
          <UiSelect label="Type" :model-value="form.eventType" :options="TYPES" @update:model-value="form.eventType = $event" />
          <UiInput label="Location" :model-value="form.location" @update:model-value="form.location = $event" />
          <UiInput label="Starts" :model-value="form.startsAt" :type="form.allDay ? 'date' : 'datetime-local'" required
            @update:model-value="form.startsAt = $event" />
          <UiInput label="Ends" :model-value="form.endsAt" :type="form.allDay ? 'date' : 'datetime-local'"
            @update:model-value="form.endsAt = $event" />
        </div>
        <label class="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" :checked="form.allDay" @change="form.allDay = ($event.target as HTMLInputElement).checked" />
          All-day event
        </label>
        <div>
          <p class="mb-1 text-sm font-medium text-slate-700">Visible to</p>
          <div class="flex gap-4 text-sm">
            <label v-for="a in ['staff', 'parents', 'students']" :key="a" class="flex items-center gap-1.5">
              <input type="checkbox" :checked="form.audience.includes(a)"
                @change="toggleAudience(a, ($event.target as HTMLInputElement).checked)" />
              {{ a }}
            </label>
          </div>
        </div>
        <UiInput label="Details" :model-value="form.description" @update:model-value="form.description = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showModal = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="saving" @click="save">{{ editing ? 'Save changes' : 'Create event' }}</UiButton>
      </template>
    </UiModal>
  </div>
</template>
