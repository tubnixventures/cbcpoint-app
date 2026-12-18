<script setup lang="ts">
import { reactive, ref } from 'vue'
import { financeApi } from '@/api/modules/finance'
import { useResource } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiModal from '@/components/ui/UiModal.vue'

const ui = useUiStore()
const tab = ref('invoices')
const q = ref('')
const invoices = useResource(() => financeApi.invoices(q.value ? { q: q.value } : undefined))
const accounts = useResource(() => financeApi.accounts(q.value ? { q: q.value } : undefined))
const transactions = useResource(() => financeApi.transactions({ limit: '50', ...(q.value ? { q: q.value } : {}) }))
const receipts = useResource(() => financeApi.receipts(q.value ? { q: q.value } : undefined))
const showInvoice = ref(false)
const saving = ref(false)
const form = reactive({ studentId: '', academicYearId: '', termId: '', classId: '', dueDate: '', description: '', amount: 0 })

function reloadAll() {
  void invoices.reload()
  void accounts.reload()
  void transactions.reload()
  void receipts.reload()
}

async function createInvoice() {
  if (!form.studentId || !form.academicYearId || !form.termId || !form.classId || !form.dueDate || !(form.amount > 0)) {
    ui.notify('error', 'Fill student, year, term, class, due date, and a positive amount.')
    return
  }
  saving.value = true
  try {
    await financeApi.createInvoice({
      studentId: form.studentId,
      academicYearId: form.academicYearId,
      termId: form.termId,
      classId: form.classId,
      currency: 'KES',
      dueDate: form.dueDate,
      items: [{ description: form.description || 'School fees', amount: Number(form.amount) }],
    })
    ui.notify('success', 'Invoice issued')
    showInvoice.value = false
    void invoices.reload()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Finance" subtitle="Fee accounts, invoices, transactions, and receipts.">
      <template #actions>
        <UiButton variant="primary" @click="showInvoice = true">New invoice</UiButton>
      </template>
    </PageHeader>
    <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <UiTabs v-model="tab" :tabs="[
        { id: 'invoices', label: 'Invoices' },
        { id: 'accounts', label: 'Accounts' },
        { id: 'transactions', label: 'Transactions' },
        { id: 'receipts', label: 'Receipts' },
      ]" />
      <div class="w-full min-w-0 sm:max-w-sm">
        <SearchBar v-model="q" placeholder="Search invoices, references, students…" @search="reloadAll" @clear="reloadAll" />
      </div>
    </div>
    <div>
      <UiCard v-if="tab === 'invoices'">
        <UiTable :columns="[{ key: 'invoiceNumber', label: 'Invoice' }, { key: 'studentId', label: 'Student' }, { key: 'totalAmount', label: 'Total' }, { key: 'status', label: 'Status' }]"
          :rows="invoices.data.value ?? []" :loading="invoices.loading.value" empty-text="No invoices yet.">
          <template #cell-status="{ value }"><UiBadge :tone="value === 'paid' ? 'green' : 'amber'">{{ value }}</UiBadge></template>
        </UiTable>
      </UiCard>
      <UiCard v-if="tab === 'accounts'">
        <UiTable :columns="[{ key: 'studentId', label: 'Student' }, { key: 'balance', label: 'Balance' }]"
          :rows="accounts.data.value ?? []" :loading="accounts.loading.value" empty-text="No fee accounts yet." />
      </UiCard>
      <UiCard v-if="tab === 'transactions'">
        <UiTable :columns="[{ key: 'reference', label: 'Reference' }, { key: 'provider', label: 'Provider' }, { key: 'amount', label: 'Amount' }, { key: 'status', label: 'Status' }]"
          :rows="transactions.data.value ?? []" :loading="transactions.loading.value" empty-text="No transactions yet." />
      </UiCard>
      <UiCard v-if="tab === 'receipts'">
        <UiTable :columns="[{ key: 'receiptNumber', label: 'Receipt' }, { key: 'amount', label: 'Amount' }, { key: 'issuedAt', label: 'Issued' }]"
          :rows="receipts.data.value ?? []" :loading="receipts.loading.value" empty-text="No receipts yet." />
      </UiCard>
    </div>
    <UiModal v-if="showInvoice" title="New invoice" @close="showInvoice = false">
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Student ID" :model-value="form.studentId" required @update:model-value="form.studentId = $event" />
        <UiInput label="Class ID" :model-value="form.classId" required @update:model-value="form.classId = $event" />
        <UiInput label="Academic year ID" :model-value="form.academicYearId" required @update:model-value="form.academicYearId = $event" />
        <UiInput label="Term ID" :model-value="form.termId" required @update:model-value="form.termId = $event" />
        <UiInput label="Due date" :model-value="form.dueDate" type="date" required @update:model-value="form.dueDate = $event" />
        <UiInput label="Amount (KES)" :model-value="form.amount" type="number" required @update:model-value="form.amount = Number($event)" />
        <div class="sm:col-span-2">
          <UiInput label="Description" :model-value="form.description" @update:model-value="form.description = $event" />
        </div>
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showInvoice = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="saving" @click="createInvoice">Issue invoice</UiButton>
      </template>
    </UiModal>
  </div>
</template>
