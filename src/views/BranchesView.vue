<script setup lang="ts">
import { reactive, ref } from 'vue'
import { institutionsApi } from '@/api/modules/institutions'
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

const ui = useUiStore()
const q = ref('')
const list = useResource(() => institutionsApi.branches(q.value ? { q: q.value } : undefined))
const showCreate = ref(false)
const saving = ref(false)
const form = reactive({ name: '', code: '', countyOrState: '', town: '', address: '', email: '', phone: '' })

async function create() {
  saving.value = true
  try {
    const res = await ui.runActivity(
      {
        eventName: 'Creating branch',
        loadingTitle: 'Creating branch…',
        loadingMessage: `Adding ${form.name || 'new campus'} to your school.`,
        successTitle: 'Branch created',
        successMessage: `${form.name || 'New branch'} has been created.`,
      },
      async () => institutionsApi.createBranch({ ...form }),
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
    <PageHeader title="Branches" subtitle="Campuses under this school.">
      <template #actions>
        <UiButton variant="primary" @click="showCreate = true">New branch</UiButton>
      </template>
    </PageHeader>
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search branches by name, code, town…" :loading="list.loading.value"
        @search="list.reload()" @clear="list.reload()" />
    </div>
    <UiCard>
      <UiTable
        :columns="[
          { key: 'name', label: 'Name' },
          { key: 'code', label: 'Code' },
          { key: 'town', label: 'Town' },
          { key: 'status', label: 'Status' },
        ]"
        :rows="list.data.value ?? []"
        :loading="list.loading.value"
        :error="list.error.value"
        empty-text="No branches yet."
        @retry="list.reload()"
      >
        <template #cell-status="{ value }">
          <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ value }}</UiBadge>
        </template>
      </UiTable>
    </UiCard>
    <UiModal v-if="showCreate" title="New branch" @close="showCreate = false">
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Name" :model-value="form.name" required @update:model-value="form.name = $event" />
        <UiInput label="Code" :model-value="form.code" required @update:model-value="form.code = $event" />
        <UiInput label="County" :model-value="form.countyOrState" required @update:model-value="form.countyOrState = $event" />
        <UiInput label="Town" :model-value="form.town" required @update:model-value="form.town = $event" />
        <UiInput label="Address" :model-value="form.address" required @update:model-value="form.address = $event" />
        <UiInput label="Email" :model-value="form.email" type="email" required @update:model-value="form.email = $event" />
        <UiInput label="Phone" :model-value="form.phone" required @update:model-value="form.phone = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showCreate = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="saving" @click="create">Create branch</UiButton>
      </template>
    </UiModal>
  </div>
</template>
