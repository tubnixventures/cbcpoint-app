<script setup lang="ts">
import { reactive, ref } from 'vue'
import { operationsApi } from '@/api/modules/operations'
import { useResource } from '@/composables/useResource'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiAlert from '@/components/ui/UiAlert.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import RichEditor from '@/components/ui/RichEditor.vue'
import UiModal from '@/components/ui/UiModal.vue'

const auth = useAuthStore()
const ui = useUiStore()
const q = ref('')
const list = useResource(() => operationsApi.assignments(q.value ? { q: q.value } : undefined))
const showCreate = ref(false)
const saving = ref(false)
const form = reactive({ title: '', description: '', subjectId: '', classId: '', maxScore: 100, gradingCriteria: '', dueDate: '' })

async function create() {
  if (!form.title || !form.subjectId || !form.classId || !form.dueDate) {
    ui.notify('error', 'Title, subject, class, and due date are required.')
    return
  }
  saving.value = true
  try {
    const res = await ui.runActivity(
      {
        eventName: 'Publishing assignment',
        loadingTitle: 'Publishing assignment…',
        loadingMessage: `Creating ${form.title} for class ${form.classId}.`,
        successTitle: 'Assignment published',
        successMessage: `${form.title} is now live for learners.`,
      },
      async () => operationsApi.createAssignment({ ...form, maxScore: Number(form.maxScore) }),
    )
    if (res) {
      showCreate.value = false
      void list.reload()
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Assignments" subtitle="Published classwork and homework.">
      <template #actions>
        <UiButton variant="primary" @click="showCreate = true">New assignment</UiButton>
      </template>
    </PageHeader>
    <UiAlert v-if="!auth.hasInstitution" tone="info">
      Classwork from your teachers appears here automatically. If this list is empty, ask your school to
      link your account using your email address or birth certificate number.
    </UiAlert>
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search assignments…" :loading="list.loading.value"
        @search="list.reload()" @clear="list.reload()" />
    </div>
    <UiCard>
      <UiTable
        :columns="[
          { key: 'title', label: 'Title' },
          { key: 'dueDate', label: 'Due' },
          { key: 'maxScore', label: 'Max score' },
        ]"
        :rows="list.data.value ?? []"
        :loading="list.loading.value"
        :error="list.error.value"
        empty-text="No assignments yet."
        @retry="list.reload()"
      />
    </UiCard>
    <UiModal v-if="showCreate" title="New assignment" @close="showCreate = false">
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Title" :model-value="form.title" required @update:model-value="form.title = $event" />
        <UiInput label="Due date" :model-value="form.dueDate" type="date" required @update:model-value="form.dueDate = $event" />
        <UiInput label="Subject ID" :model-value="form.subjectId" required @update:model-value="form.subjectId = $event" />
        <UiInput label="Class ID" :model-value="form.classId" required @update:model-value="form.classId = $event" />
        <UiInput label="Max score" :model-value="form.maxScore" type="number" @update:model-value="form.maxScore = Number($event)" />
        <UiInput label="Grading criteria" :model-value="form.gradingCriteria" @update:model-value="form.gradingCriteria = $event" />
        <div class="sm:col-span-2">
          <div>
            <label class="mb-1 block text-sm font-medium text-slate-700">Description</label>
            <RichEditor :model-value="form.description" :compact="true" min-height="110px" placeholder="Describe the assignment…"
              @update:model-value="form.description = $event" />
          </div>
        </div>
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showCreate = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="saving" @click="create">Publish</UiButton>
      </template>
    </UiModal>
  </div>
</template>
