<script setup lang="ts">
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const auth = useAuthStore()
const ui = useUiStore()

const currentId = computed(() => auth.context?.activeMembershipId ?? '')

async function change(e: Event) {
  const id = (e.target as HTMLSelectElement).value
  if (!id || id === currentId.value) return
  await ui.runActivity(
    {
      eventName: 'Switching portal',
      loadingTitle: 'Switching school portal…',
      loadingMessage: 'Updating active institution permissions and session context.',
      successTitle: 'Portal switched',
      successMessage: 'Active school portal updated.',
    },
    async () => auth.switchPortal(id),
  )
}
</script>

<template>
  <select
    v-if="auth.memberships.length > 1"
    :value="currentId"
    class="input min-w-0 flex-1 max-w-[180px] !py-1.5 text-sm sm:flex-initial sm:max-w-[220px]"
    aria-label="Switch school portal"
    @change="change"
  >
    <option v-for="m in auth.memberships" :key="m.id" :value="m.id">
      {{ m.institutionName ?? m.institutionId }} · {{ m.accountType }}
    </option>
  </select>
  <span v-else class="min-w-0 flex-1 truncate text-sm font-semibold text-slate-700 sm:flex-initial">
    {{ auth.memberships[0]?.institutionName ?? '' }}
  </span>
</template>
