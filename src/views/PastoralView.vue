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
import UiModal from '@/components/ui/UiModal.vue'

const ui = useUiStore()
const q = ref('')
const list = useResource(() => peopleApi.pastoralRecords(q.value ? { q: q.value } : undefined))
const showRecord = ref(false)
const saving = ref(false)
const form = reactive({ studentId: '', category: 'merit', title: '', pointsDelta: 0 })

async function record() {
  if (!form.studentId || !form.title) {
    ui.notify('error', 'Student and title are required.')
    return
  }
  saving.value = true
  try {
    const res = await ui.runActivity(
      {
        eventName: 'Saving pastoral record',
        loadingTitle: 'Saving pastoral record…',
        loadingMessage: `Logging ${form.category} entry "${form.title}".`,
        successTitle: 'Pastoral record saved',
        successMessage: 'The pastoral entry has been recorded.',
      },
      async () => peopleApi.recordPastoral({ ...form, pointsDelta: Number(form.pointsDelta) }),
    )
    if (res) {
      showRecord.value = false
      void list.reload()
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Pastoral" subtitle="Merits, incidents, sickbay, and wellbeing notes.">
      <template #actions>
        <UiButton variant="primary" @click="showRecord = true">New record</UiButton>
      </template>
    </PageHeader>
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search pastoral entries…" :loading="list.loading.value"
        @search="list.reload()" @clear="list.reload()" />
    </div>
    <UiCard>
      <UiTable :columns="[{ key: 'title', label: 'Entry' }, { key: 'category', label: 'Category' }, { key: 'pointsDelta', label: 'Points' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" :error="list.error.value" empty-text="No pastoral records yet."
        @retry="list.reload()">
        <template #cell-category="{ value }">
          <UiBadge :tone="value === 'merit' ? 'green' : 'amber'">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
    <UiModal v-if="showRecord" title="New pastoral record" @close="showRecord = false">
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Student ID" :model-value="form.studentId" required @update:model-value="form.studentId = $event" />
        <UiSelect label="Category" :model-value="form.category"
          :options="['merit', 'incident', 'sickbay', 'wellbeing'].map((v) => ({ value: v, label: v }))"
          @update:model-value="form.category = $event" />
        <UiInput label="Title" :model-value="form.title" required @update:model-value="form.title = $event" />
        <UiInput label="Points" :model-value="form.pointsDelta" type="number" @update:model-value="form.pointsDelta = Number($event)" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showRecord = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="saving" @click="record">Save</UiButton>
      </template>
    </UiModal>
  </div>
</template>
