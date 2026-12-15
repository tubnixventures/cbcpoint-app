<script setup lang="ts">
import { campusApi } from '@/api/modules/campus'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'

const list = useResource(() => campusApi.clubs())
</script>

<template>
  <div>
    <PageHeader title="Co-curricular" subtitle="Clubs, events, awards, and student elections." />
    <UiCard>
      <UiTable :columns="[{ key: 'name', label: 'Club' }, { key: 'category', label: 'Category' }, { key: 'maxMembers', label: 'Capacity' }]"
        :rows="list.data.value ?? []" :loading="list.loading.value" empty-text="No clubs yet." />
    </UiCard>
  </div>
</template>
