<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { institutionsApi } from '@/api/modules/institutions'
import { useResource } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiAlert from '@/components/ui/UiAlert.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'

const ui = useUiStore()
const settings = useResource(() => institutionsApi.paymentSettings())
const saving = ref(false)
const form = reactive<Record<string, unknown>>({})

watch(
  () => settings.data.value,
  (v) => {
    if (v) Object.assign(form, v)
  },
  { immediate: true },
)

async function save() {
  saving.value = true
  try {
    await institutionsApi.updatePaymentSettings({ ...form })
    ui.notify('success', 'Payment settings saved')
    void settings.reload()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <PageHeader title="Payment settings" subtitle="Public gateway configuration. Secrets live in the vault.">
      <template #actions>
        <RouterLink to="/secret-keys" class="btn-secondary">Manage secret keys</RouterLink>
      </template>
    </PageHeader>
    <UiSkeleton v-if="settings.loading.value" :lines="5" />
    <UiAlert v-else-if="settings.error.value" tone="error">{{ settings.error.value }}</UiAlert>
    <UiCard v-else title="Gateway configuration">
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="M-Pesa shortcode" :model-value="String(form.mpesaShortcode ?? '')"
          @update:model-value="form.mpesaShortcode = $event" />
        <UiSelect label="M-Pesa environment" :model-value="String(form.mpesaEnvironment ?? 'sandbox')"
          :options="[{ value: 'sandbox', label: 'Sandbox' }, { value: 'production', label: 'Production' }]"
          @update:model-value="form.mpesaEnvironment = $event" />
        <UiInput label="Paystack public key" :model-value="String(form.paystackPublicKey ?? '')"
          @update:model-value="form.paystackPublicKey = $event" />
        <UiInput label="Callback base URL" :model-value="String(form.callbackBaseUrl ?? '')"
          placeholder="https://…" @update:model-value="form.callbackBaseUrl = $event" />
        <label class="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" :checked="Boolean(form.allowPartialPayments)"
            @change="form.allowPartialPayments = ($event.target as HTMLInputElement).checked" />
          Allow partial payments
        </label>
        <label class="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" :checked="Boolean(form.autoAllocateOldestInvoices)"
            @change="form.autoAllocateOldestInvoices = ($event.target as HTMLInputElement).checked" />
          Auto-allocate oldest invoices
        </label>
      </div>
      <div class="mt-4">
        <UiButton variant="primary" :loading="saving" @click="save">Save settings</UiButton>
      </div>
    </UiCard>
  </div>
</template>
