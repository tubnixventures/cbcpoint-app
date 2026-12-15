import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { ApiError, onUnauthorized, setAuthTokenGetter } from '@/api/client'
import { onDomainsUnauthorized, setDomainsTokenGetter } from '@/api/domainsClient'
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
  const portal = computed(() => context.value?.activePortal ?? 'institution')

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
    setDomainsTokenGetter(() => accessToken.value)
    onDomainsUnauthorized(() => logout(true))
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

  async function seedDemo(): Promise<void> {
    busy.value = true
    error.value = null
    try {
      await authApi.sandboxBootstrap()
    } catch (err) {
      const msg = (err as Error).message
      error.value = msg.includes('403') || msg.includes('disabled') || msg.includes('Sandbox')
        ? 'Demo mode needs a development backend with sandbox bootstrap enabled.'
        : msg
      throw new Error(error.value)
    } finally {
      busy.value = false
    }
  }

  async function switchPortal(membershipId: string): Promise<void> {
    const res = await authApi.switchPortal(membershipId)
    if (res.accessToken) persist(res.accessToken, res.refreshToken ?? refreshToken.value)
    await fetchMe()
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
    can,
    login,
    seedDemo,
    logout,
    refresh,
    fetchMe,
    fetchProfile,
    switchPortal,
    bootstrap,
  }
})
