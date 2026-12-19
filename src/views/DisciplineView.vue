<script setup lang="ts">
import { reactive, ref } from 'vue'
import { peopleApi } from '@/api/modules/people'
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
import RichEditor from '@/components/ui/RichEditor.vue'
import { htmlToText } from '@/utils/sanitizeHtml'
import UiModal from '@/components/ui/UiModal.vue'

const ui = useUiStore()
const q = ref('')
const list = useResource(() => peopleApi.disciplineCases(q.value ? { q: q.value } : undefined))
const showOpen = ref(false)
const saving = ref(false)
const form = reactive({ subjectType: 'student', studentId: '', severity: 'minor', category: '', title: '', description: '' })

async function openCase() {
  if (!form.title || !htmlToText(form.description) || (form.subjectType === 'student' && !form.studentId)) {
    ui.notify('error', 'Title, description, and the subject are required.')
    return
  }
  saving.value = true
  try {
    const res = await ui.runActivity(
      {
        eventName: 'Opening discipline case',
        loadingTitle: 'Opening discipline case…',
        loadingMessage: `Logging case "${form.title}" (${form.severity}).`,
        successTitle: 'Discipline case opened',
        successMessage: 'The discipline record has been opened.',
      },
      async () => peopleApi.openDisciplineCase({ ...form }),
    )
    if (res) {
      showOpen.value = false
      void list.reload()
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Discipline" subtitle="Student and staff cases with full timelines.">
      <template #actions>
        <UiButton variant="primary" @click="showOpen = true">Open case</UiButton>
      </template>
    </PageHeader>
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search discipline cases…" :loading="list.loading.value"
        @search="list.reload()" @clear="list.reload()" />
    </div>
    <UiCard>
      <UiTable :columns="[{ key: 'title', label: 'Case' }, { key: 'severity', label: 'Severity' }, { key: 'status', label: 'Status' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" :error="list.error.value" empty-text="No discipline cases yet."
        @retry="list.reload()">
        <template #cell-severity="{ value }">
          <UiBadge :tone="value === 'serious' ? 'red' : value === 'major' ? 'amber' : 'slate'">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
    <UiModal v-if="showOpen" title="Open discipline case" @close="showOpen = false">
      <div class="grid gap-3 sm:grid-cols-2">
        <UiSelect label="Subject" :model-value="form.subjectType"
          :options="[{ value: 'student', label: 'Student' }, { value: 'staff', label: 'Staff' }]"
          @update:model-value="form.subjectType = $event" />
        <UiInput label="Student ID" :model-value="form.studentId" @update:model-value="form.studentId = $event" />
        <UiSelect label="Severity" :model-value="form.severity"
          :options="['minor', 'major', 'serious'].map((v) => ({ value: v, label: v }))"
          @update:model-value="form.severity = $event" />
        <UiInput label="Category" :model-value="form.category" @update:model-value="form.category = $event" />
        <div class="sm:col-span-2">
          <UiInput label="Title" :model-value="form.title" required @update:model-value="form.title = $event" />
        </div>
        <div class="sm:col-span-2">
          <div>
            <label class="mb-1 block text-sm font-medium text-slate-700">Description</label>
            <RichEditor :model-value="form.description" :compact="true" min-height="110px" placeholder="Describe the incident…"
              @update:model-value="form.description = $event" />
          </div>
        </div>
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showOpen = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="saving" @click="openCase">Open case</UiButton>
      </template>
    </UiModal>
  </div>
</template>
