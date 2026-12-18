<script setup lang="ts">
import { computed, ref } from 'vue'
import { academicsApi } from '@/api/modules/academics'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import StatCard from '@/components/domain/StatCard.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiAlert from '@/components/ui/UiAlert.vue'
import UiErrorState from '@/components/ui/UiErrorState.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'

const q = ref('')
const structure = useResource(() => academicsApi.structure(q.value ? { q: q.value } : undefined))

const years = computed(() => asList(structure.data.value?.years))
const terms = computed(() => asList(structure.data.value?.terms))
const classes = computed(() => asList(structure.data.value?.classes))
const subjects = computed(() => asList(structure.data.value?.subjects))

function asList(v: unknown): Record<string, unknown>[] {
  return Array.isArray(v) ? (v as Record<string, unknown>[]) : []
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Academics" subtitle="Years, terms, classes, streams, and subjects." />
    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search classes, subjects, years…" :loading="structure.loading.value"
        @search="structure.reload()" @clear="structure.reload()" />
    </div>
    <UiSkeleton v-if="structure.loading.value" :lines="5" />
    <UiErrorState v-else-if="structure.error.value" :message="structure.error.value" @retry="structure.reload()" />
    <div v-else class="space-y-4">
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Academic years" :value="years.length" />
        <StatCard label="Terms" :value="terms.length" />
        <StatCard label="Classes" :value="classes.length" />
        <StatCard label="Subjects" :value="subjects.length" />
      </div>
      <div class="grid gap-4 lg:grid-cols-2">
        <UiCard title="Classes">
          <UiTable :columns="[{ key: 'name', label: 'Class' }, { key: 'gradeLevel', label: 'Grade' }]"
            :rows="classes" empty-text="No classes yet." />
        </UiCard>
        <UiCard title="Subjects">
          <UiTable :columns="[{ key: 'name', label: 'Subject' }, { key: 'code', label: 'Code' }]"
            :rows="subjects" empty-text="No subjects yet." />
        </UiCard>
      </div>
    </div>
  </div>
</template>
