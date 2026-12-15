<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { useInstitutionStore } from '@/stores/institution'
import PageHeader from '@/components/domain/PageHeader.vue'
import StatCard from '@/components/domain/StatCard.vue'
import PaymentReadinessCards from '@/components/domain/PaymentReadinessCards.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiSkeleton from '@/components/ui/UiSkeleton.vue'

const auth = useAuthStore()
const inst = useInstitutionStore()
const { institution, branches, readiness, loading } = storeToRefs(inst)

onMounted(() => {
  void inst.fetchCore()
  void inst.fetchReadiness()
})

const readyCount = computed(() => readiness.value.filter((r) => r.ready).length)

const shortcuts = computed(() => {
  const all = [
    { to: '/students', label: 'Students', perm: 'students.read' },
    { to: '/finance', label: 'Finance', perm: 'finance.read' },
    { to: '/payments', label: 'Payments', perm: 'payments.record' },
    { to: '/attendance', label: 'Attendance', perm: 'attendance.read' },
    { to: '/results', label: 'Results', perm: '' },
    { to: '/staff', label: 'Staff', perm: 'staff.read' },
  ]
  return all.filter((s) => !s.perm || auth.can(s.perm))
})
</script>

<template>
  <div>
    <PageHeader :title="`Welcome, ${auth.context?.fullName ?? 'there'}`" :subtitle="`${inst.name} · ${auth.portal} portal`" />
    <UiSkeleton v-if="loading && !institution" :lines="4" />
    <div v-else class="space-y-4">
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="School" :value="inst.name" :hint="String(institution?.subscriptionTier ?? 'starter')" to="/institution" />
        <StatCard label="Branches" :value="branches.length" hint="Campuses" to="/branches" />
        <StatCard label="My portals" :value="auth.memberships.length" hint="Schools you belong to" to="/profile" />
        <StatCard label="Gateways ready" :value="`${readyCount}/3`" hint="M-Pesa · Paystack · Bank" to="/secret-keys" />
      </div>
      <PaymentReadinessCards :readiness="readiness" />
      <UiCard title="Shortcuts" subtitle="Jump to the tools you use most.">
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <RouterLink v-for="s in shortcuts" :key="s.to" :to="s.to"
            class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-100">
            {{ s.label }}
          </RouterLink>
        </div>
      </UiCard>
    </div>
  </div>
</template>
