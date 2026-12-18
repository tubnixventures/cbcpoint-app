<script setup lang="ts">
import { reactive, ref } from 'vue'
import { campusApi } from '@/api/modules/campus'
import { institutionsApi } from '@/api/modules/institutions'
import { useResource } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiModal from '@/components/ui/UiModal.vue'

const ui = useUiStore()
const tab = ref('consents')
const q = ref('')
const consents = useResource(() => campusApi.consents(q.value ? { q: q.value } : undefined))
const pickups = useResource(() => campusApi.pickups(q.value ? { q: q.value } : undefined))
const showLink = ref(false)
const saving = ref(false)
const form = reactive({ email: '', fullName: '', phone: '', studentIds: '' })

function reloadAll() {
  void consents.reload()
  void pickups.reload()
}

async function link() {
  const studentIds = form.studentIds.split(',').map((s) => s.trim()).filter(Boolean)
  if (!form.email || !form.fullName || studentIds.length === 0) {
    ui.notify('error', 'Email, name, and at least one student ID are required.')
    return
  }
  saving.value = true
  try {
    const res = await ui.runActivity(
      {
        eventName: 'Linking guardian',
        loadingTitle: 'Linking guardian…',
        loadingMessage: `Connecting ${form.fullName} to ${studentIds.length} learner account(s).`,
        successTitle: 'Guardian linked',
        successMessage: `${form.fullName} is now linked to the selected learners.`,
      },
      async () =>
        institutionsApi.onboardGuardian({
          email: form.email,
          fullName: form.fullName,
          phone: form.phone || undefined,
          studentIds,
        }),
    )
    if (res) {
      showLink.value = false
      reloadAll()
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Guardians" subtitle="Consent slips, pickups, and linked parent accounts.">
      <template #actions>
        <UiButton variant="primary" @click="showLink = true">Link guardian</UiButton>
      </template>
    </PageHeader>
    <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <UiTabs v-model="tab" :tabs="[{ id: 'consents', label: 'Consents' }, { id: 'pickups', label: 'Pickups' }]" />
      <div class="w-full min-w-0 sm:max-w-sm">
        <SearchBar v-model="q" placeholder="Search consents or pickup delegates…" @search="reloadAll" @clear="reloadAll" />
      </div>
    </div>
    <div>
      <UiCard v-if="tab === 'consents'">
        <UiTable :columns="[{ key: 'title', label: 'Form' }, { key: 'category', label: 'Category' }, { key: 'status', label: 'Status' }]"
          :rows="consents.data.value ?? []" :loading="consents.loading.value" :error="consents.error.value" empty-text="No consent forms yet."
          @retry="consents.reload()" />
      </UiCard>
      <UiCard v-else>
        <UiTable :columns="[{ key: 'fullName', label: 'Delegate' }, { key: 'relationship', label: 'Relation' }, { key: 'phone', label: 'Phone' }]"
          :rows="pickups.data.value ?? []" :loading="pickups.loading.value" :error="pickups.error.value" empty-text="No pickup delegates yet."
          @retry="pickups.reload()" />
      </UiCard>
    </div>
    <UiModal v-if="showLink" title="Link guardian" @close="showLink = false">
      <div class="grid gap-3">
        <UiInput label="Full name" :model-value="form.fullName" required @update:model-value="form.fullName = $event" />
        <UiInput label="Email" :model-value="form.email" type="email" required @update:model-value="form.email = $event" />
        <UiInput label="Phone (optional)" :model-value="form.phone" @update:model-value="form.phone = $event" />
        <UiInput label="Student IDs (comma-separated)" :model-value="form.studentIds" required
          @update:model-value="form.studentIds = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showLink = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="saving" @click="link">Link</UiButton>
      </template>
    </UiModal>
  </div>
</template>
