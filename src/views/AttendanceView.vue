<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { nanoid } from 'nanoid'
import { academicsApi } from '@/api/modules/academics'
import { operationsApi } from '@/api/modules/operations'
import { ApiError } from '@/api/client'
import { useResource } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import { useSyncStore } from '@/stores/sync'
import { cacheRead, readCached } from '@/pwa/outbox'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiAlert from '@/components/ui/UiAlert.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'

const ui = useUiStore()
const sync = useSyncStore()

const STATUSES = ['present', 'absent', 'late', 'excused', 'sick', 'suspended'] as const
type Status = (typeof STATUSES)[number]
const TONE: Record<Status, 'green' | 'red' | 'amber' | 'blue' | 'slate'> = {
  present: 'green',
  absent: 'red',
  late: 'amber',
  excused: 'blue',
  sick: 'amber',
  suspended: 'slate',
}

const today = () => new Date().toISOString().slice(0, 10)
const form = reactive({ classId: '', date: today() })
const marks = ref<Record<string, Status>>({})
const saving = ref(false)
const rosterStale = ref(false)

const structure = useResource<Record<string, unknown>>(async () => {
  try {
    const data = await academicsApi.structure()
    await cacheRead('structure', data)
    return data
  } catch (err) {
    const cached = await readCached<Record<string, unknown>>('structure')
    if (cached) {
      rosterStale.value = true
      return cached
    }
    throw err
  }
})
const classes = computed(() => {
  const list = structure.data.value?.classes
  return Array.isArray(list) ? (list as Array<Record<string, unknown>>) : []
})
const activeYearId = computed(() => {
  const years = structure.data.value?.years
  const list = Array.isArray(years) ? (years as Array<Record<string, unknown>>) : []
  return String(list.find((y) => y.isActive)?.id ?? list[0]?.id ?? '')
})

const roster = useResource<Array<Record<string, unknown>>>(async () => {
  if (!form.classId) return []
  const key = `roster:${form.classId}`
  try {
    const all = await academicsApi.students()
    const mine = all.filter((s) => String(s.currentClassId ?? '') === form.classId)
    await cacheRead(key, mine)
    rosterStale.value = false
    return mine
  } catch (err) {
    const cached = await readCached<Array<Record<string, unknown>>>(key)
    if (cached) {
      rosterStale.value = true
      return cached
    }
    throw err
  }
})

const summary = computed(() => {
  const counts: Record<string, number> = {}
  for (const s of Object.values(marks.value)) counts[s] = (counts[s] ?? 0) + 1
  return counts
})

function defaultMarks() {
  const next: Record<string, Status> = {}
  for (const s of roster.data.value ?? []) next[String(s.id)] = 'present'
  marks.value = next
}

async function loadExisting() {
  try {
    const records = await operationsApi.attendance({ classId: form.classId })
    const same = records.filter((r) => String(r.date ?? '').slice(0, 10) === form.date)
    if (!same.length) return
    const next: Record<string, Status> = { ...marks.value }
    for (const r of same) {
      const st = String(r.status)
      if ((STATUSES as readonly string[]).includes(st)) next[String(r.studentId)] = st as Status
    }
    marks.value = next
  } catch {
    /* offline or unreadable — keep defaults */
  }
}

watch(
  () => [form.classId, form.date] as const,
  async () => {
    if (!form.classId) {
      roster.data.value = []
      marks.value = {}
      return
    }
    await roster.reload()
    defaultMarks()
    void loadExisting()
  },
)

function cycle(id: string) {
  const order: Status[] = ['present', 'absent', 'late', 'excused', 'sick']
  const current = marks.value[id] ?? 'present'
  marks.value[id] = order[(order.indexOf(current) + 1) % order.length]!
}

async function save() {
  const students = roster.data.value ?? []
  if (!form.classId || !students.length || !form.date) {
    ui.notify('error', 'Pick a class with learners first.')
    return
  }
  if (!activeYearId.value) {
    ui.notify('error', 'No academic year is set up yet.')
    return
  }
  saving.value = true
  try {
    const res = (await operationsApi.markAttendance({
      classId: form.classId,
      academicYearId: activeYearId.value,
      date: form.date,
      mode: 'daily',
      clientBatchId: `web_${form.classId}_${form.date}_${nanoid(8)}`,
      entries: students.map((s) => ({ studentId: String(s.id), status: marks.value[String(s.id)] ?? 'present' })),
    })) as { recordedCount?: number; dedupedCount?: number }
    const dupes = res.dedupedCount ? ` (${res.dedupedCount} unchanged skipped)` : ''
    ui.notify('success', `Register saved for ${res.recordedCount ?? students.length} learners.${dupes}`)
  } catch (err) {
    if (err instanceof ApiError && err.code === 'OFFLINE_QUEUED') {
      ui.notify('success', 'Register saved offline — it will sync when you are back online.')
    } else {
      ui.notify('error', (err as Error).message)
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <PageHeader title="Class register" subtitle="Tap a learner to cycle their status, then save the register.">
      <template #actions>
        <UiButton variant="primary" :loading="saving" :disabled="!form.classId" @click="save">
          {{ sync.online ? 'Save register' : 'Save offline' }}
        </UiButton>
      </template>
    </PageHeader>
    <UiAlert v-if="!sync.online" tone="info" class="mb-4">
      You are offline. The last loaded roster is shown and your register will queue for automatic sync.
    </UiAlert>
    <UiAlert v-else-if="rosterStale" tone="info" class="mb-4">
      Showing the last synced roster while the connection recovers.
    </UiAlert>
    <div class="grid gap-3 sm:grid-cols-2">
      <UiSelect label="Class" :model-value="form.classId"
        :options="[{ value: '', label: 'Choose a class…' }, ...classes.map((c) => ({ value: String(c.id), label: String(c.name ?? c.id) }))]"
        @update:model-value="form.classId = $event" />
      <UiInput label="Date" :model-value="form.date" type="date" @update:model-value="form.date = $event" />
    </div>
    <UiCard class="mt-4">
      <UiSkeleton v-if="roster.loading.value || structure.loading.value" :lines="6" />
      <UiAlert v-else-if="roster.error.value" tone="error">{{ roster.error.value }}</UiAlert>
      <p v-else-if="!form.classId" class="py-8 text-center text-sm text-slate-400">Choose a class to load its register.</p>
      <p v-else-if="!(roster.data.value ?? []).length" class="py-8 text-center text-sm text-slate-400">
        No learners in this class yet.
      </p>
      <ul v-else class="divide-y divide-slate-100">
        <li v-for="s in roster.data.value ?? []" :key="String(s.id)">
          <button type="button" class="flex w-full items-center justify-between gap-3 px-1 py-2.5 text-left hover:bg-slate-50"
            @click="cycle(String(s.id))">
            <span class="min-w-0">
              <strong class="block truncate text-sm">{{ String(s.fullName ?? s.id) }}</strong>
              <span class="block text-xs text-slate-400">{{ String(s.admissionNumber ?? '') }}</span>
            </span>
            <UiBadge :tone="TONE[marks[String(s.id)] ?? 'present']">{{ marks[String(s.id)] ?? 'present' }}</UiBadge>
          </button>
        </li>
      </ul>
      <div v-if="(roster.data.value ?? []).length" class="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span v-for="(n, st) in summary" :key="st">{{ st }}: <strong class="tabular-nums">{{ n }}</strong></span>
      </div>
    </UiCard>
    <p class="mt-3 text-xs text-slate-400">Tip: tap a row repeatedly to move present → absent → late → excused → sick.</p>
  </div>
</template>
