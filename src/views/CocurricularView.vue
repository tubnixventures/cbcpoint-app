<script setup lang="ts">
import { ref } from 'vue'
import { campusApi } from '@/api/modules/campus'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'

const q = ref('')
const list = useResource(() => campusApi.clubs(q.value ? { q: q.value } : undefined))
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Co-curricular" subtitle="Clubs, events, awards, and student elections." />
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search clubs or categories…" :loading="list.loading.value"
        @search="list.reload()" @clear="list.reload()" />
    </div>
    <UiCard>
      <UiTable :columns="[{ key: 'name', label: 'Club' }, { key: 'category', label: 'Category' }, { key: 'maxMembers', label: 'Capacity' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" :error="list.error.value" empty-text="No clubs yet."
        @retry="list.reload()" />
    </UiCard>
  </div>
</template>
