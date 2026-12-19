import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { ApiError, onUnauthorized, setAuthRefresher, setAuthTokenGetter } from '@/api/client'
import { setDomainsTokenGetter } from '@/api/domainsClient'
import { authApi, type AuthContext, type Membership } from '@/api/modules/auth'

const ACCESS_KEY = 'cbcpoint.accessToken'
const REFRESH_KEY = 'cbcpoint.refreshToken'
const BILLING_KEY = 'cbcpoint.billingToken'

export interface SubscriptionRequiredOutcome {
  subscriptionRequired: true
  billingToken: string
  totalDue: number
  currency: string
  period: string
}

export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref<string | null>(localStorage.getItem(ACCESS_KEY))
  const refreshToken = ref<string | null>(localStorage.getItem(REFRESH_KEY))
  const billingToken = ref<string | null>(sessionStorage.getItem(BILLING_KEY))
  const context = ref<AuthContext | null>(null)
  const memberships = ref<Membership[]>([])
  const profile = ref<Record<string, unknown> | null>(null)
  const bootstrapped = ref(false)
  const busy = ref(false)
  const error = ref<string | null>(null)

  const isAuthenticated = computed(() => Boolean(accessToken.value))
  const permissions = computed(() => context.value?.resolvedPermissions ?? [])
  const portal = computed(
    () => context.value?.activePortal || context.value?.accountType || context.value?.role || 'institution',
  )
  const hasInstitution = computed(() => Boolean(context.value?.activeInstitutionId))

  function can(permission: string): boolean {
    if (permissions.value.includes('*')) return true
    if (permissions.value.includes(permission)) return true
    const [domain] = permission.split('.')
    return permissions.value.includes(`${domain}.*`)
  }

  function persist(access: string | null, refresh: string | null) {
    accessToken.value = access
    refreshToken.value = refresh
    if (access) localStorage.setItem(ACCESS_KEY, access)
    else localStorage.removeItem(ACCESS_KEY)
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
    else localStorage.removeItem(REFRESH_KEY)
  }

  function setBillingToken(token: string | null) {
    billingToken.value = token
    if (token) sessionStorage.setItem(BILLING_KEY, token)
    else sessionStorage.removeItem(BILLING_KEY)
  }

  function wireClient() {
    setAuthTokenGetter(() => accessToken.value)
    onUnauthorized(() => logout(true))
    setAuthRefresher(() => refresh())
    setDomainsTokenGetter(() => accessToken.value)
  }

  async function fetchMe(): Promise<void> {
    const me = await authApi.me()
    context.value = me.auth
    memberships.value = me.memberships
  }

  async function fetchProfile(): Promise<void> {
    try {
      profile.value = await authApi.profile()
    } catch {
      profile.value = null
    }
  }

  async function login(body: Record<string, unknown>) {
    busy.value = true
    error.value = null
    try {
      const res = await authApi.login(body)
      if (res.mfaRequired) return res
      setBillingToken(null)
      persist(res.accessToken, res.refreshToken)
      await fetchMe()
      void fetchProfile()
      return res
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        const outcome = (err.details[0] ?? {}) as Partial<SubscriptionRequiredOutcome>
        if (outcome.billingToken) {
          setBillingToken(outcome.billingToken)
          error.value = null
          return { subscriptionRequired: true as const, ...outcome } as SubscriptionRequiredOutcome
        }
      }
      error.value = (err as Error).message
      throw err
    } finally {
      busy.value = false
    }
  }

  /** Drop every institution-scoped store + cached resource (dynamic to avoid cycles). */
  async function resetDataStores(): Promise<void> {
    const [institutionMod, chatMod, callMod, realtimeMod, cacheMod] = await Promise.all([
      import('@/stores/institution'),
      import('@/stores/chat'),
      import('@/stores/call'),
      import('@/stores/realtime'),
      import('@/utils/resourceCache'),
    ])
    institutionMod.useInstitutionStore().$reset()
    chatMod.useChatStore().$reset()
    callMod.useCallStore().$reset()
    realtimeMod.useRealtimeStore().$reset()
    cacheMod.clearResourceCache()
  }

  async function switchPortal(membershipId: string): Promise<void> {
    const res = await authApi.switchPortal(membershipId)
    if (res.accessToken) persist(res.accessToken, res.refreshToken ?? refreshToken.value)
    await fetchMe()
    void fetchProfile()
    await resetDataStores()
    // Land on a fresh dashboard: the previous view's institution data is stale.
    const router = (await import('@/router')).default
    await router.push('/dashboard').catch(() => {})
  }

  async function refresh(): Promise<boolean> {
    if (!refreshToken.value) return false
    try {
      const res = await authApi.refresh(refreshToken.value)
      persist(res.accessToken, res.refreshToken)
      return true
    } catch {
      return false
    }
  }

  async function logout(silent = false): Promise<void> {
    if (accessToken.value && !silent) {
      try {
        await authApi.logout()
      } catch {
        /* session already gone */
      }
    }
    persist(null, null)
    setBillingToken(null)
    context.value = null
    memberships.value = []
    profile.value = null
    bootstrapped.value = false
    await resetDataStores().catch(() => {})
  }

  async function bootstrap(): Promise<void> {
    if (bootstrapped.value) return
    wireClient()
    if (accessToken.value) {
      try {
        await fetchMe()
        void fetchProfile()
      } catch {
        const ok = await refresh()
        if (ok) {
          try {
            await fetchMe()
            void fetchProfile()
          } catch {
            await logout(true)
          }
        } else {
          await logout(true)
        }
      }
    }
    bootstrapped.value = true
  }

  return {
    accessToken,
    billingToken,
    setBillingToken,
    context,
    memberships,
    profile,
    bootstrapped,
    busy,
    error,
    isAuthenticated,
    permissions,
    portal,
    hasInstitution,
    can,
    login,
    logout,
    refresh,
    fetchMe,
    fetchProfile,
    switchPortal,
    bootstrap,
  }
})
