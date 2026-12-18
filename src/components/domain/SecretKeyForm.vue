<script setup lang="ts">
import { computed } from 'vue'
import { useForm } from '@/composables/useForm'
import { GATEWAY_SECRET_TYPES, secretSubmissionSchema } from '@/api/schemas'
import { secretsApi } from '@/api/modules/secrets'
import { useUiStore } from '@/stores/ui'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiButton from '@/components/ui/UiButton.vue'

const emit = defineEmits<{ (e: 'saved'): void }>()
const ui = useUiStore()

const { values, errors, submitting, submit, reset } = useForm(secretSubmissionSchema, {
  provider: 'mpesa',
  secretType: 'consumer-key',
  value: '',
  environment: 'production',
})

const secretTypeOptions = computed(() =>
  (GATEWAY_SECRET_TYPES[String(values.provider)] ?? []).map((t) => ({ value: t, label: t })),
)

function onProvider(p: string) {
  values.provider = p
  values.secretType = GATEWAY_SECRET_TYPES[p]?.[0] ?? ''
}

async function save() {
  await submit(async (data) => {
    const res = await ui.runActivity(
      {
        eventName: 'Storing secret key',
        loadingTitle: 'Storing secret key…',
        loadingMessage: `Encrypting ${String(values.provider)} (${String(values.secretType)}) credential in the secret vault.`,
        successTitle: 'Secret key stored',
        successMessage: `Stored ${String(values.provider)} key safely in the encrypted vault.`,
      },
      async () => secretsApi.submit(data as Record<string, unknown>),
    )
    if (res) {
      reset({ provider: 'mpesa', secretType: 'consumer-key', value: '', environment: 'production' })
      emit('saved')
    }
    return res
  })
}
</script>

<template>
  <form class="grid gap-3 sm:grid-cols-2" @submit.prevent="save">
    <UiSelect label="Provider" :model-value="String(values.provider)" :error="errors.provider"
      :options="[{ value: 'mpesa', label: 'M-Pesa (Daraja)' }, { value: 'paystack', label: 'Paystack' }, { value: 'bank', label: 'Bank / PesaLink' }]"
      @update:model-value="onProvider" />
    <UiSelect label="Secret type" :model-value="String(values.secretType)" :error="errors.secretType"
      :options="secretTypeOptions" @update:model-value="values.secretType = $event" />
    <UiInput label="Secret value" :model-value="String(values.value ?? '')" type="password" autocomplete="off"
      placeholder="Paste the key from the provider dashboard" :error="errors.value" required class="sm:col-span-2"
      @update:model-value="values.value = $event" />
    <UiSelect label="Environment" :model-value="String(values.environment)" :options="[
      { value: 'production', label: 'Production / Live' },
      { value: 'sandbox', label: 'Sandbox / Test' },
    ]" @update:model-value="values.environment = $event" />
    <div class="flex items-end">
      <UiButton type="submit" variant="primary" :loading="submitting" class="w-full sm:w-auto">Store in vault</UiButton>
    </div>
    <p class="text-xs text-slate-400 sm:col-span-2">Keys are encrypted in the secret vault. Only metadata is ever shown back.</p>
  </form>
</template>
