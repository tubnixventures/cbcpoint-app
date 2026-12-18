<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { operationsApi } from '@/api/modules/operations'
import { useAuthStore } from '@/stores/auth'
import { useResource } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiModal from '@/components/ui/UiModal.vue'

const auth = useAuthStore()
const ui = useUiStore()
const q = ref('')
const canIssue = computed(() => auth.hasInstitution && (auth.can('certificates.issue') || auth.can('institution.manage') || auth.portal === 'institution'))
const list = useResource(() => operationsApi.certificates(q.value ? { q: q.value } : undefined))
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
    const res = await ui.runActivity(
      {
        eventName: 'Issuing certificate',
        loadingTitle: 'Issuing certificate…',
        loadingMessage: `Generating verifiable certificate "${form.title}".`,
        successTitle: 'Certificate issued',
        successMessage: 'Certificate generated and logged with a verification code.',
      },
      async () => operationsApi.issueCertificate({ ...form }),
    )
    if (res) {
      showIssue.value = false
      void list.reload()
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Certificates" subtitle="Verifiable student certificates across current and previous education.">
      <template v-if="canIssue" #actions>
        <UiButton variant="primary" @click="showIssue = true">Issue certificate</UiButton>
      </template>
    </PageHeader>
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search certificates by title, student, verification code…"
        :loading="list.loading.value" @search="list.reload()" @clear="list.reload()" />
    </div>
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
        :error="list.error.value"
        empty-text="No certificates yet."
        @retry="list.reload()"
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
