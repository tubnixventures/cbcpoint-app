import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { institutionsApi } from '@/api/modules/institutions'
import { secretsApi, type GatewayReadiness } from '@/api/modules/secrets'

export const useInstitutionStore = defineStore('institution', () => {
  const institution = ref<Record<string, unknown> | null>(null)
  const branches = ref<Record<string, unknown>[]>([])
  const paymentSettings = ref<Record<string, unknown> | null>(null)
  const readiness = ref<GatewayReadiness[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const name = computed(() => String(institution.value?.name ?? 'CBCPoint'))
  const mpesaReady = computed(() => readiness.value.find((r) => r.gateway === 'mpesa')?.ready ?? false)

  async function fetchCore(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const [inst, list, settings] = await Promise.all([
        institutionsApi.current(),
        institutionsApi.branches().catch(() => []),
        institutionsApi.paymentSettings().catch(() => null),
      ])
      institution.value = inst
      branches.value = list
      paymentSettings.value = settings
    } catch (err) {
      error.value = (err as Error).message
    } finally {
      loading.value = false
    }
  }

  async function fetchReadiness(): Promise<void> {
    try {
      readiness.value = await secretsApi.readiness()
    } catch {
      readiness.value = []
    }
  }

  function $reset() {
    institution.value = null
    branches.value = []
    paymentSettings.value = null
    readiness.value = []
    error.value = null
  }

  return { institution, branches, paymentSettings, readiness, loading, error, name, mpesaReady, fetchCore, fetchReadiness, $reset }
})
