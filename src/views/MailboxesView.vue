<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { mailApi } from '@/api/modules/mail'
import { useResource } from '@/composables/useResource'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiAlert from '@/components/ui/UiAlert.vue'
import UiErrorState from '@/components/ui/UiErrorState.vue'

const auth = useAuthStore()
const ui = useUiStore()
const iid = () => auth.context?.activeInstitutionId ?? ''
const isRoot = computed(() => Boolean(auth.context?.isInstitutionOwner || auth.can('institution.manage') || auth.can('*')))

const tab = ref('mine')
const q = ref('')

const list = useResource(() => mailApi.mailboxes(iid(), q.value ? { q: q.value } : undefined))

const mailboxErrorMessage = computed(() => {
  const err = list.error.value ?? 'Could not load mailboxes.'
  if (/could not reach|network|offline|fetch/i.test(err)) return `${err} Is the email service running?`
  return err
})
const auditList = useResource(async () => {
  if (!isRoot.value) return []
  try {
    return await mailApi.auditMailboxes(iid(), q.value ? { q: q.value } : undefined)
  } catch {
    return await mailApi.mailboxes(iid(), { includeAllStaff: 'true', ...(q.value ? { q: q.value } : {}) })
  }
})
const domains = useResource(() => mailApi.domains(iid()))

function rowsOf(v: unknown): Record<string, unknown>[] {
  if (Array.isArray(v)) return v as Record<string, unknown>[]
  const items = (v as { items?: unknown } | null)?.items
  return Array.isArray(items) ? (items as Record<string, unknown>[]) : []
}

const showCreate = ref(false)
const saving = ref(false)
const form = reactive({ domainId: '', address: '', displayName: '' })

interface AliasSuggestion {
  alias: string
  address: string
  available: boolean
  recommended: boolean
  source: string
}
const suggestName = ref('')
const suggestKind = ref('person')
const suggestContext = ref('')
const suggesting = ref(false)
const suggestions = ref<AliasSuggestion[]>([])
const aiUsed = ref(false)
const checking = ref(false)
const availability = ref<{ available: boolean; reason?: string } | null>(null)
let checkTimer: ReturnType<typeof setTimeout> | null = null

const availabilityMessage = computed(() => {
  if (!form.address || !form.address.includes('@')) return ''
  if (checking.value) return 'Checking availability…'
  if (!availability.value) return ''
  if (availability.value.available) return 'Available — this address is free.'
  switch (availability.value.reason) {
    case 'address_taken': return 'Taken — another mailbox already uses this address.'
    case 'domain_not_hosted': return 'This domain is not hosted on CBCPoint.'
    case 'domain_not_active': return 'Email is not active for this domain yet.'
    case 'domain_not_yours': return 'This domain belongs to another institution.'
    default: return 'Not available.'
  }
})

function queueAvailabilityCheck() {
  availability.value = null
  if (checkTimer) clearTimeout(checkTimer)
  if (!form.address || !form.address.includes('@')) return
  checkTimer = setTimeout(async () => {
    checking.value = true
    try {
      availability.value = await mailApi.checkAddress(iid(), form.address.trim())
    } catch {
      availability.value = null
    } finally {
      checking.value = false
    }
  }, 400)
}

async function suggest() {
  if (!form.domainId || suggestName.value.trim().length < 2) {
    ui.notify('error', 'Pick a domain and enter a staff or school name first.')
    return
  }
  suggesting.value = true
  try {
    const res = await mailApi.suggestAliases({
      institutionId: iid(),
      domainId: form.domainId,
      fullName: suggestName.value.trim(),
      kind: suggestKind.value,
      ...(suggestContext.value.trim() ? { context: suggestContext.value.trim() } : {}),
    })
    suggestions.value = res.suggestions
    aiUsed.value = res.aiUsed
    const pick = res.suggestions.find((s) => s.recommended && s.available)
    if (pick) {
      form.address = pick.address
      queueAvailabilityCheck()
    }
    if (!form.displayName) form.displayName = suggestName.value.trim()
  } catch (e) {
    ui.notify('error', e instanceof Error ? e.message : 'Could not load suggestions.')
  } finally {
    suggesting.value = false
  }
}

function pickSuggestion(s: AliasSuggestion) {
  if (!s.available) return
  form.address = s.address
  availability.value = { available: true }
}

function reloadAll() {
  void list.reload()
  if (isRoot.value) void auditList.reload()
}

async function create() {
  if (!form.domainId || !form.address || !form.displayName) {
    ui.notify('error', 'Domain, address, and display name are required.')
    return
  }
  if (availability.value && !availability.value.available) {
    ui.notify('error', availabilityMessage.value || 'That address is not available.')
    return
  }
  saving.value = true
  try {
    const res = await ui.runActivity(
      {
        eventName: 'Creating mailbox',
        loadingTitle: 'Creating mailbox…',
        loadingMessage: `Provisioning ${form.address}.`,
        successTitle: 'Mailbox created',
        successMessage: `${form.address} is ready to send and receive school email.`,
      },
      async () => mailApi.createMailbox({ institutionId: iid(), ...form }),
    )
    if (res) {
      showCreate.value = false
      reloadAll()
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="School email" subtitle="Mailboxes on your custom domains and institution-wide staff inbox audit.">
      <template #actions>
        <UiButton variant="primary" @click="showCreate = true">New mailbox</UiButton>
      </template>
    </PageHeader>

    <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <UiTabs
        v-if="isRoot"
        v-model="tab"
        :tabs="[
          { id: 'mine', label: 'Mailboxes' },
          { id: 'audit', label: 'Staff Inboxes (Audit & Security)' },
        ]"
      />
      <div class="w-full min-w-0 sm:max-w-sm">
        <SearchBar v-model="q" placeholder="Search mailbox address or staff name…" @search="reloadAll" @clear="reloadAll" />
      </div>
    </div>

    <UiErrorState
      v-if="list.error.value && tab === 'mine'"
      title="Could not load mailboxes"
      :message="mailboxErrorMessage"
      @retry="list.reload()"
    />
    <UiCard v-else-if="tab === 'mine'">
      <UiTable
        :columns="[{ key: 'address', label: 'Address' }, { key: 'displayName', label: 'Name' }, { key: 'status', label: 'Status' }]"
        :rows="rowsOf(list.data.value)"
        :loading="list.loading.value"
        empty-text="No mailboxes yet."
      >
        <template #cell-status="{ value }">
          <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ value }}</UiBadge>
        </template>
        <template #actions="{ row }">
          <RouterLink :to="`/mail/${row.id}`" class="btn-secondary !px-3 !py-1.5">Open</RouterLink>
        </template>
      </UiTable>
    </UiCard>

    <template v-else>
      <UiAlert tone="info">
        Institution root audit view — inspect any staff member's inbox, sent mail, and folders for compliance and security.
      </UiAlert>
      <UiCard>
        <UiTable
          :columns="[
            { key: 'ownerName', label: 'Staff Member' },
            { key: 'address', label: 'Address' },
            { key: 'displayName', label: 'Display Name' },
            { key: 'status', label: 'Status' },
          ]"
          :rows="rowsOf(auditList.data.value)"
          :loading="auditList.loading.value"
          :error="auditList.error.value"
          empty-text="No staff mailboxes found."
          @retry="auditList.reload()"
        >
          <template #cell-ownerName="{ row }">
            {{ row.ownerName ?? row.staffName ?? row.displayName ?? '—' }}
          </template>
          <template #cell-status="{ value }">
            <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ value }}</UiBadge>
          </template>
          <template #actions="{ row }">
            <RouterLink :to="`/mail/${row.id}?audit=1`" class="btn-secondary !px-3 !py-1.5">Audit inbox</RouterLink>
          </template>
        </UiTable>
      </UiCard>
    </template>

    <UiModal v-if="showCreate" title="New mailbox" @close="showCreate = false">
      <div class="grid gap-3">
        <UiSelect label="Domain" :model-value="form.domainId"
          :options="rowsOf(domains.data.value).map((d) => ({ value: String(d.id), label: String(d.domain ?? d.id) }))"
          @update:model-value="form.domainId = $event; suggestions = []" />
        <div class="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">AI alias suggestions</p>
          <div class="grid gap-3 sm:grid-cols-2">
            <UiInput label="Staff or school name" :model-value="suggestName" placeholder="Brian Mangana"
              @update:model-value="suggestName = $event" />
            <UiSelect label="Kind" :model-value="suggestKind"
              :options="[{ value: 'person', label: 'Person' }, { value: 'school', label: 'School / office' }]"
              @update:model-value="suggestKind = $event" />
          </div>
          <UiInput label="Role (optional)" :model-value="suggestContext" placeholder="e.g. teacher, bursar, admissions"
            @update:model-value="suggestContext = $event" />
          <div>
            <UiButton variant="secondary" :loading="suggesting" @click="suggest">Suggest aliases</UiButton>
            <p v-if="aiUsed" class="mt-1 text-xs text-slate-500">Includes Cloudflare AI picks for this name.</p>
          </div>
          <div v-if="suggestions.length > 0" class="flex flex-wrap gap-2">
            <button
              v-for="s in suggestions"
              :key="s.address"
              type="button"
              :disabled="!s.available"
              :title="s.available ? `Use ${s.address}` : `${s.address} is taken`"
              class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition"
              :class="s.address === form.address
                ? 'border-brand-600 bg-brand-50 text-brand-800'
                : s.available
                  ? 'border-slate-300 bg-white text-slate-700 hover:border-brand-400 hover:text-brand-700'
                  : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through'"
              @click="pickSuggestion(s)"
            >
              {{ s.address }}
              <span v-if="s.recommended && s.available" class="rounded-full bg-brand-600 px-1.5 py-px text-[10px] font-bold uppercase text-white">Default</span>
              <span v-else-if="s.source === 'ai' && s.available" class="rounded-full bg-teal-100 px-1.5 py-px text-[10px] font-bold uppercase text-teal-700">AI</span>
            </button>
          </div>
        </div>
        <div>
          <UiInput label="Address" :model-value="form.address" placeholder="info@school.ac.ke" required
            @update:model-value="form.address = $event; queueAvailabilityCheck()" />
          <p v-if="availabilityMessage" class="mt-1 text-xs"
            :class="availability?.available ? 'text-emerald-600' : checking ? 'text-slate-500' : 'text-red-600'">
            {{ availabilityMessage }}
          </p>
          <p v-else class="mt-1 text-xs text-slate-400">Type any address — even on our own domains — to check if it is free.</p>
        </div>
        <UiInput label="Display name" :model-value="form.displayName" placeholder="School Office" required
          @update:model-value="form.displayName = $event" />
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showCreate = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="saving" @click="create">Create</UiButton>
      </template>
    </UiModal>
  </div>
</template>
