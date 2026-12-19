<script setup lang="ts">
import { cell } from '@/composables/useResource'
import UiErrorState from '@/components/ui/UiErrorState.vue'

export interface TableColumn {
  key: string
  label: string
}

withDefaults(
  defineProps<{
    columns: TableColumn[]
    rows: Record<string, unknown>[]
    loading?: boolean
    error?: string | null
    emptyText?: string
    rowKey?: string
  }>(),
  { loading: false, error: null, emptyText: 'Nothing to show yet.', rowKey: 'id' },
)

const emit = defineEmits<{ (e: 'retry'): void }>()
</script>

<template>
  <UiErrorState v-if="error && !loading" :message="error" @retry="emit('retry')" />
  <div v-else class="table-wrap">
    <table class="w-full border-collapse text-left">
      <thead>
        <tr>
          <th v-for="c in columns" :key="c.key" scope="col" class="th first:sm:rounded-tl-lg last:sm:rounded-tr-lg">
            {{ c.label }}
          </th>
          <th v-if="$slots.actions" scope="col" class="th text-right sm:rounded-tr-lg"><span class="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100 bg-white">
        <template v-if="loading">
          <tr v-for="i in 3" :key="`sk-${i}`" class="animate-pulse">
            <td v-for="c in columns" :key="c.key" class="td">
              <div class="h-3.5 w-24 rounded bg-slate-200/80" />
            </td>
            <td v-if="$slots.actions" class="td text-right">
              <div class="ml-auto h-3.5 w-14 rounded bg-slate-200/80" />
            </td>
          </tr>
        </template>
        <tr v-else-if="rows.length === 0">
          <td :colspan="columns.length + ($slots.actions ? 1 : 0)" class="td py-10 text-center text-slate-400">
            {{ emptyText }}
          </td>
        </tr>
        <tr v-for="row in rows" v-else :key="String(row[rowKey] ?? Math.random())" class="transition-colors hover:bg-slate-50/80">
          <td v-for="c in columns" :key="c.key" class="td">
            <slot :name="`cell-${c.key}`" :row="row" :value="cell(row, c.key)">
              {{ cell(row, c.key) }}
            </slot>
          </td>
          <td v-if="$slots.actions" class="td text-right">
            <slot name="actions" :row="row" />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
