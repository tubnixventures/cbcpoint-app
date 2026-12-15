<script setup lang="ts">
import { reactive, ref } from 'vue'
import { operationsApi } from '@/api/modules/operations'
import { useResource } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiModal from '@/components/ui/UiModal.vue'

const ui = useUiStore()
const list = useResource(() => operationsApi.certificates())
const showIssue = ref(false)
const saving = ref(false)
const form = reactive({ studentId: '', title: '', academicYearLabel: '', gradeAwarded: '' })

async function issue() {
  if (!form.studentId || !form.title || !form.academicYearLabel) {
    ui.notify('error', 'Student, title, and academic year are required.')
    return
  }
  saving.value = true
  try {
    await operationsApi.issueCertificate({ ...form })
    ui.notify('success', 'Certificate issued')
    showIssue.value = false
    void list.reload()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <PageHeader title="Certificates" subtitle="Verifiable student certificates.">
      <template #actions>
        <UiButton variant="primary" @click="showIssue = true">Issue certificate</UiButton>
      </template>
    </PageHeader>
    <UiCard>
      <UiTable
        :columns="[
          { key: 'studentName', label: 'Student' },
          { key: 'title', label: 'Title' },
          { key: 'verificationCode', label: 'Code' },
          { key: 'status', label: 'Status' },
        ]"
        :rows="list.data.value ?? []"
        :loading="list.loading.value"
        empty-text="No certificates yet."
      >
        <template #cell-status="{ value }">
          <UiBadge :tone="value === 'active' ? 'green' : 'red'">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
    <UiModal v-if="showIssue" title="Issue certificate" @close="showIssue = false">
      <div class="grid gap-3">
        <UiInput label="Student ID" :model-value="form.studentId" required @update:model-value="form.studentId = $event" />
        <UiInput label="Title" :model-value="form.title" required @update:model-value="form.title = $event" />
        <UiInput label="Academic year" :model-value="form.academicYearLabel" placeholder="2026" required
          @update:model-value="form.academicYearLabel = $event" />
        <UiInput label="Grade awarded (optional)" :model-value="form.gradeAwarded" @update:model-value="form.gradeAwarded = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showIssue = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="saving" @click="issue">Issue</UiButton>
      </template>
    </UiModal>
  </div>
</template>
