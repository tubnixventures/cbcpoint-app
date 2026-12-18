<script setup lang="ts">
import { reactive, ref } from 'vue'
import { operationsApi } from '@/api/modules/operations'
import { useResource } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import UiModal from '@/components/ui/UiModal.vue'

const ui = useUiStore()
const q = ref('')
const history = useResource(() => operationsApi.attendance(q.value ? { q: q.value } : undefined))
const showMark = ref(false)
const saving = ref(false)
const form = reactive({ classId: '', academicYearId: '', date: '', mode: 'daily', entries: '' })

const toneFor = (s: unknown) =>
  s === 'present' ? 'green' : s === 'absent' ? 'red' : s === 'late' ? 'amber' : 'slate'

async function mark() {
  const allowed = ['present', 'absent', 'late', 'excused', 'sick', 'suspended']
  const entries = form.entries
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [studentId = '', status = ''] = line.split(',').map((p) => p.trim())
      return { studentId, status }
    })
  if (!form.classId || !form.academicYearId || !form.date || entries.length === 0) {
    ui.notify('error', 'Fill class, academic year, date, and at least one entry line.')
    return
  }
  if (entries.some((e) => !e.studentId || !allowed.includes(e.status))) {
    ui.notify('error', 'Each line must be "studentId,status" with a valid status.')
    return
  }
  saving.value = true
  try {
    const res = await ui.runActivity(
      {
        eventName: 'Marking attendance',
        loadingTitle: 'Saving attendance…',
        loadingMessage: `Recording ${entries.length} attendance entries for ${form.date}.`,
        successTitle: 'Attendance marked',
        successMessage: `Saved ${entries.length} learner attendance records.`,
      },
      async () => operationsApi.markAttendance({ ...form, entries }),
    )
    if (res) {
      showMark.value = false
      void history.reload()
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Attendance" subtitle="Daily and lesson attendance history.">
      <template #actions>
        <UiButton variant="primary" @click="showMark = true">Mark attendance</UiButton>
      </template>
    </PageHeader>
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search attendance by student, date, status…" :loading="history.loading.value"
        @search="history.reload()" @clear="history.reload()" />
    </div>
    <UiCard>
      <UiTable
        :columns="[
          { key: 'date', label: 'Date' },
          { key: 'studentId', label: 'Student' },
          { key: 'status', label: 'Status' },
        ]"
        :rows="history.data.value ?? []"
        :loading="history.loading.value"
        :error="history.error.value"
        empty-text="No attendance records yet."
        @retry="history.reload()"
      >
        <template #cell-status="{ value }">
          <UiBadge :tone="toneFor(value)">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
    <UiModal v-if="showMark" title="Mark attendance" @close="showMark = false">
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Class ID" :model-value="form.classId" required @update:model-value="form.classId = $event" />
        <UiInput label="Academic year ID" :model-value="form.academicYearId" required @update:model-value="form.academicYearId = $event" />
        <UiInput label="Date" :model-value="form.date" type="date" required @update:model-value="form.date = $event" />
        <UiSelect label="Mode" :model-value="form.mode"
          :options="[{ value: 'daily', label: 'Daily' }, { value: 'lesson', label: 'Lesson' }]"
          @update:model-value="form.mode = $event" />
        <div class="sm:col-span-2">
          <UiTextarea label="Entries (one per line: studentId,status)" :model-value="form.entries"
            placeholder="stu_abc123,present" :rows="5" @update:model-value="form.entries = $event" />
        </div>
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showMark = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="saving" @click="mark">Save attendance</UiButton>
      </template>
    </UiModal>
  </div>
</template>
