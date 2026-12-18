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
import UiTabs from '@/components/ui/UiTabs.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiModal from '@/components/ui/UiModal.vue'

const ui = useUiStore()
const tab = ref('directory')
const q = ref('')
const directory = useResource(() => peopleApi.staff(q.value ? { q: q.value } : undefined))
const leaves = useResource(() => peopleApi.staffLeaves(q.value ? { q: q.value } : undefined))
const showOnboard = ref(false)
const saving = ref(false)
const form = reactive({ fullName: '', jobTitle: '', department: '', employmentType: 'permanent', hireDate: '', staffCategory: 'teaching', email: '' })

function reloadAll() {
  void directory.reload()
  void leaves.reload()
}

async function onboard() {
  if (!form.fullName || !form.jobTitle || !form.department || !form.hireDate) {
    ui.notify('error', 'Name, job title, department, and hire date are required.')
    return
  }
  saving.value = true
  try {
    const res = await ui.runActivity(
      {
        eventName: 'Onboarding staff member',
        loadingTitle: 'Onboarding staff member…',
        loadingMessage: `Creating staff profile for ${form.fullName}.`,
        successTitle: 'Staff member onboarded',
        successMessage: `${form.fullName} has been added to the staff directory.`,
      },
      async () => peopleApi.onboardStaff({ ...form }),
    )
    if (res) {
      showOnboard.value = false
      void directory.reload()
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Staff" subtitle="Directory and leave applications.">
      <template #actions>
        <UiButton variant="primary" @click="showOnboard = true">Onboard staff</UiButton>
      </template>
    </PageHeader>
    <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <UiTabs v-model="tab" :tabs="[{ id: 'directory', label: 'Directory' }, { id: 'leaves', label: 'Leaves' }]" />
      <div class="w-full min-w-0 sm:max-w-sm">
        <SearchBar v-model="q" placeholder="Search staff name, title, code…" @search="reloadAll" @clear="reloadAll" />
      </div>
    </div>
    <div>
      <UiCard v-if="tab === 'directory'">
        <UiTable :columns="[{ key: 'fullName', label: 'Name' }, { key: 'jobTitle', label: 'Title' }, { key: 'staffCode', label: 'Code' }, { key: 'status', label: 'Status' }]"
          :rows="directory.data.value ?? []" :loading="directory.loading.value" :error="directory.error.value" empty-text="No staff yet."
          @retry="directory.reload()">
          <template #cell-status="{ value }">
            <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ value }}</UiBadge>
          </template>
        </UiTable>
      </UiCard>
      <UiCard v-else>
        <UiTable :columns="[{ key: 'staffId', label: 'Staff' }, { key: 'leaveType', label: 'Type' }, { key: 'status', label: 'Status' }]"
          :rows="leaves.data.value ?? []" :loading="leaves.loading.value" :error="leaves.error.value" empty-text="No leave requests yet."
          @retry="leaves.reload()" />
      </UiCard>
    </div>
    <UiModal v-if="showOnboard" title="Onboard staff" @close="showOnboard = false">
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Full name" :model-value="form.fullName" required @update:model-value="form.fullName = $event" />
        <UiInput label="Email (optional)" :model-value="form.email" type="email" @update:model-value="form.email = $event" />
        <UiInput label="Job title" :model-value="form.jobTitle" required @update:model-value="form.jobTitle = $event" />
        <UiInput label="Department" :model-value="form.department" required @update:model-value="form.department = $event" />
        <UiSelect label="Category" :model-value="form.staffCategory"
          :options="[{ value: 'teaching', label: 'Teaching' }, { value: 'support', label: 'Support' }]"
          @update:model-value="form.staffCategory = $event" />
        <UiSelect label="Employment" :model-value="form.employmentType"
          :options="['permanent', 'contract', 'intern', 'visiting'].map((v) => ({ value: v, label: v }))"
          @update:model-value="form.employmentType = $event" />
        <UiInput label="Hire date" :model-value="form.hireDate" type="date" required @update:model-value="form.hireDate = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showOnboard = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="saving" @click="onboard">Onboard</UiButton>
      </template>
    </UiModal>
  </div>
</template>
