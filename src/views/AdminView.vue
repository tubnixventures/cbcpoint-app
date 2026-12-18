<script setup lang="ts">
import { campusApi } from '@/api/modules/campus'
import { useResource, cell } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import StatCard from '@/components/domain/StatCard.vue'
import UiErrorState from '@/components/ui/UiErrorState.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'

const overview = useResource(() => campusApi.adminOverview())
</script>

<template>
  <div>
    <PageHeader title="Platform admin" subtitle="Cross-school metrics and configuration." />
    <UiSkeleton v-if="overview.loading.value" :lines="4" />
    <UiErrorState v-else-if="overview.error.value" :message="overview.error.value" @retry="overview.reload()" />
    <div v-else class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard label="Institutions" :value="cell(overview.data.value ?? {}, 'institutionCount', '0')" />
      <StatCard label="Users" :value="cell(overview.data.value ?? {}, 'userCount', '0')" />
      <StatCard label="Students" :value="cell(overview.data.value ?? {}, 'studentCount', '0')" />
      <StatCard label="Revenue (KES)" :value="cell(overview.data.value ?? {}, 'totalRevenue', '0')" />
    </div>
  </div>
</template>
