<script setup lang="ts">
import { ref } from 'vue'
import { useForm } from '@/composables/useForm'
import { studentSchema } from '@/api/schemas'
import { academicsApi } from '@/api/modules/academics'
import { useResource } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiModal from '@/components/ui/UiModal.vue'

const ui = useUiStore()
const list = useResource(() => academicsApi.students())
const classes = useResource(() => academicsApi.structure())
const showEnroll = ref(false)

const { values, errors, submitting, submit, reset } = useForm(studentSchema, {
  admissionNumber: '',
  fullName: '',
  dateOfBirth: '',
  gender: 'M',
  currentClassId: '',
  currentAcademicYearId: '',
})

function classOptions(): Array<{ value: string; label: string }> {
  const raw = classes.data.value?.classes
  if (!Array.isArray(raw)) return []
  return raw.map((c) => ({ value: String(c.id), label: String(c.name) }))
}

async function enroll() {
  try {
    const saved = await submit(async (data) => academicsApi.enrollStudent(data))
    if (saved) {
      ui.notify('success', 'Student enrolled')
      showEnroll.value = false
      reset()
      void list.reload()
    }
  } catch (err) {
    ui.notify('error', (err as Error).message)
  }
}
</script>

<template>
  <div>
    <PageHeader title="Students" subtitle="Enrolled learners and their classes.">
      <template #actions>
        <UiButton variant="primary" @click="showEnroll = true">Enroll student</UiButton>
      </template>
    </PageHeader>
    <UiCard>
      <UiTable
        :columns="[
          { key: 'admissionNumber', label: 'Adm No' },
          { key: 'fullName', label: 'Name' },
          { key: 'enrollmentStatus', label: 'Status' },
        ]"
        :rows="list.data.value ?? []"
        :loading="list.loading.value"
        empty-text="No students enrolled yet."
      >
        <template #cell-enrollmentStatus="{ value }">
          <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
    <UiModal v-if="showEnroll" title="Enroll student" @close="showEnroll = false">
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Admission number" :model-value="String(values.admissionNumber ?? '')" :error="errors.admissionNumber" required
          @update:model-value="values.admissionNumber = $event" />
        <UiInput label="Full name" :model-value="String(values.fullName ?? '')" :error="errors.fullName" required
          @update:model-value="values.fullName = $event" />
        <UiInput label="Date of birth" :model-value="String(values.dateOfBirth ?? '')" type="date" :error="errors.dateOfBirth" required
          @update:model-value="values.dateOfBirth = $event" />
        <UiSelect label="Gender" :model-value="String(values.gender ?? 'M')"
          :options="[{ value: 'M', label: 'Male' }, { value: 'F', label: 'Female' }, { value: 'Other', label: 'Other' }]"
          @update:model-value="values.gender = $event" />
        <UiSelect label="Class" :model-value="String(values.currentClassId ?? '')" :error="errors.currentClassId"
          :options="classOptions()" @update:model-value="values.currentClassId = $event" />
        <UiInput label="Academic year ID" :model-value="String(values.currentAcademicYearId ?? '')" :error="errors.currentAcademicYearId" required
          @update:model-value="values.currentAcademicYearId = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showEnroll = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="submitting" @click="enroll">Enroll</UiButton>
      </template>
    </UiModal>
  </div>
</template>
