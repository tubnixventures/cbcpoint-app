<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { calendarApi } from '@/api/modules/calendar'
import { useAuthStore } from '@/stores/auth'
import { useInstitutionStore } from '@/stores/institution'
import { useResource } from '@/composables/useResource'
import PageHeader from '@/components/domain/PageHeader.vue'
import StatCard from '@/components/domain/StatCard.vue'
import PaymentReadinessCards from '@/components/domain/PaymentReadinessCards.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiAlert from '@/components/ui/UiAlert.vue'
import UiErrorState from '@/components/ui/UiErrorState.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'

const auth = useAuthStore()
const inst = useInstitutionStore()
const { institution, branches, readiness, loading, error } = storeToRefs(inst)

onMounted(() => {
  if (auth.hasInstitution) {
    void inst.fetchCore()
    void inst.fetchReadiness()
  }
})

const readyCount = computed(() => readiness.value.filter((r) => r.ready).length)
const upcoming = useResource(async () => {
  if (!auth.hasInstitution || !inst.hasModule('calendar')) return []
  try {
    return await calendarApi.upcoming(5)
  } catch {
    return []
  }
})

onMounted(() => {
  void inst.fetchModules().then(() => void upcoming.reload())
})

const shortcuts = computed(() => {
  if (!auth.hasInstitution) {
    if (auth.portal === 'parent') {
      return [
        { to: '/guardian-links', label: 'My Learners & Reset Password' },
        { to: '/results', label: 'Results & History' },
        { to: '/certificates', label: 'Certificates' },
        { to: '/institution', label: 'Search Schools' },
        { to: '/subscription', label: 'Subscriptions' },
        { to: '/profile', label: 'My Profile' },
      ]
    }
    return [
      { to: '/results', label: 'Previous Results & History' },
      { to: '/certificates', label: 'Certificates' },
      { to: '/vault-docs', label: 'Document Vault' },
      { to: '/guardian-links', label: 'Guardian Links' },
      { to: '/institution', label: 'Search Schools' },
      { to: '/profile', label: 'My Profile & Location' },
    ]
  }
  const all = [
    { to: '/students', label: 'Students', perm: 'students.read' },
    { to: '/finance', label: 'Finance', perm: 'finance.read', feature: 'fees' },
    { to: '/payments', label: 'Payments', perm: 'payments.record', feature: 'fees' },
    { to: '/attendance', label: 'Attendance', perm: 'attendance.read' },
    { to: '/calendar', label: 'Calendar', perm: 'calendar.read', feature: 'calendar' },
    { to: '/results', label: 'Results', perm: '' },
    { to: '/staff', label: 'Staff', perm: 'staff.read' },
  ]
  return all.filter((s) => (!s.perm || auth.can(s.perm)) && (!s.feature || inst.hasModule(s.feature)))
})
</script>

<template>
  <div>
    <PageHeader
      :title="`Welcome, ${auth.context?.fullName ?? 'there'}`"
      :subtitle="auth.hasInstitution ? `${inst.name} · ${auth.portal} portal` : `${auth.portal} portal · No active school linked`"
    />
    <UiSkeleton v-if="auth.hasInstitution && loading && !institution" :lines="4" />
    <UiErrorState
      v-else-if="auth.hasInstitution && error && !institution"
      :message="error"
      @retry="() => { void inst.fetchCore(); void inst.fetchReadiness() }"
    />
    <div v-else class="space-y-4">
      <UiAlert v-if="!auth.hasInstitution && auth.portal === 'student'" tone="info">
        You are not currently linked to an active school. Current classwork and attendance are unavailable,
        but you can browse your previous education records (results, certificates, academic history), document vault,
        guardian links, and school search.
      </UiAlert>
      <UiAlert v-else-if="!auth.hasInstitution && auth.portal === 'parent'" tone="info">
        Manage your children directly from <strong>My Learners & Links</strong> — you can create learner accounts,
        keep their village and home location updated, and reset their passwords anytime.
      </UiAlert>

      <div v-if="auth.hasInstitution" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="School" :value="inst.name" :hint="String(institution?.subscriptionTier ?? 'starter')" to="/institution" />
        <StatCard label="Branches" :value="branches.length" hint="Campuses" to="/branches" />
        <StatCard label="My portals" :value="auth.memberships.length" hint="Schools you belong to" to="/profile" />
        <StatCard label="Gateways ready" :value="`${readyCount}/3`" hint="M-Pesa · Paystack · Bank" to="/secret-keys" />
      </div>
      <div v-else class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Portal" :value="auth.portal" hint="Independent access active" to="/profile" />
        <StatCard label="Previous education" value="Available" hint="Results & certificates" to="/results" />
        <StatCard label="School links" :value="auth.memberships.length" hint="Active institutions" to="/institution" />
      </div>

      <PaymentReadinessCards v-if="auth.hasInstitution" :readiness="readiness" />
      <UiCard v-if="auth.hasInstitution && inst.hasModule('calendar') && (upcoming.data.value ?? []).length"
        title="Coming up" subtitle="Next on the school calendar.">
        <ul class="divide-y divide-slate-100">
          <li v-for="ev in upcoming.data.value ?? []" :key="ev.id" class="flex items-center justify-between gap-3 py-2 text-sm">
            <span class="min-w-0 truncate"><strong>{{ ev.title }}</strong>
              <span class="text-slate-400"> · {{ ev.eventType }}</span>
            </span>
            <span class="shrink-0 text-xs tabular-nums text-slate-500">{{ ev.startsAt.slice(0, 10) }}</span>
          </li>
        </ul>
        <RouterLink to="/calendar" class="mt-2 inline-block text-sm font-semibold text-brand-600 hover:underline">
          Open calendar →
        </RouterLink>
      </UiCard>
      <UiCard title="Shortcuts" subtitle="Jump to the tools you use most.">
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <RouterLink v-for="s in shortcuts" :key="s.to" :to="s.to"
            class="min-w-0 break-words rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-100">
            {{ s.label }}
          </RouterLink>
        </div>
      </UiCard>
    </div>
  </div>
</template>
