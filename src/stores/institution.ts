import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { institutionsApi } from '@/api/modules/institutions'
import { secretsApi, type GatewayReadiness } from '@/api/modules/secrets'

export const useInstitutionStore = defineStore('institution', () => {
  const institution = ref<Record<string, unknown> | null>(null)
  const branches = ref<Record<string, unknown>[]>([])
  const paymentSettings = ref<Record<string, unknown> | null>(null)
  const readiness = ref<GatewayReadiness[]>([])
  const moduleCatalog = ref<Array<{ key: string; label: string; description: string }>>([])
  const enabledModules = ref<string[] | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const name = computed(() => String(institution.value?.name ?? 'CBCPoint'))
  const mpesaReady = computed(() => readiness.value.find((r) => r.gateway === 'mpesa')?.ready ?? false)

  /** Unknown (not yet loaded) means visible; a loaded list gates strictly. */
  function hasModule(key: string): boolean {
    if (enabledModules.value === null) return true
    return enabledModules.value.includes(key)
  }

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

  let modulesFetching = false
  async function fetchModules(force = false): Promise<void> {
    if (!force && (enabledModules.value !== null || modulesFetching)) return
    modulesFetching = true
    try {
      const res = await institutionsApi.modulesCatalog()
      moduleCatalog.value = res.modules
      enabledModules.value = res.enabledModules
    } catch {
      moduleCatalog.value = []
      enabledModules.value = null
    } finally {
      modulesFetching = false
    }
  }

  function $reset() {
    institution.value = null
    branches.value = []
    paymentSettings.value = null
    readiness.value = []
    moduleCatalog.value = []
    enabledModules.value = null
    error.value = null
  }

  return { institution, branches, paymentSettings, readiness, moduleCatalog, enabledModules, loading, error, name, mpesaReady, hasModule, fetchCore, fetchReadiness, fetchModules, $reset }
})
