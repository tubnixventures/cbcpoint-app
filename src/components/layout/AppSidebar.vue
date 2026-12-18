<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const auth = useAuthStore()
const ui = useUiStore()

interface NavItem {
  to: string
  label: string
  perm?: string | string[]
  portals?: string[]
  requiresInstitution?: boolean
}

const groups: Array<{ label: string; items: NavItem[] }> = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/profile', label: 'My Profile' },
      { to: '/subscription', label: 'My Subscription', portals: ['student', 'parent'] },
    ],
  },
  {
    label: 'School',
    items: [
      { to: '/institution', label: 'Institution & Search' },
      { to: '/branches', label: 'Branches', perm: 'branches.read', requiresInstitution: true },
      { to: '/access', label: 'Roles & Access', perm: 'staff.manage', requiresInstitution: true },
      { to: '/payment-settings', label: 'Payment Settings', perm: 'institution.manage', requiresInstitution: true },
      { to: '/secret-keys', label: 'Secret Keys', perm: 'institution.manage', requiresInstitution: true },
    ],
  },
  {
    label: 'Learning & Records',
    items: [
      { to: '/academics', label: 'Academics', requiresInstitution: true },
      { to: '/students', label: 'Students', perm: 'students.read', requiresInstitution: true },
      { to: '/attendance', label: 'Attendance', perm: 'attendance.read', requiresInstitution: true },
      { to: '/assignments', label: 'Assignments', requiresInstitution: true },
      { to: '/examinations', label: 'Examinations', requiresInstitution: true },
      { to: '/results', label: 'Results & History' },
      { to: '/certificates', label: 'Certificates' },
      { to: '/transfers', label: 'Transfers' },
    ],
  },
  {
    label: 'Money',
    items: [
      { to: '/finance', label: 'Finance', perm: 'finance.read', requiresInstitution: true },
      { to: '/payments', label: 'Payments', perm: 'payments.record', requiresInstitution: true },
      { to: '/payroll', label: 'Payroll', perm: 'payroll.read', requiresInstitution: true },
      { to: '/billing', label: 'Platform Bill', perm: ['institution.manage', 'finance.read'], requiresInstitution: true },
    ],
  },
  {
    label: 'People',
    items: [
      { to: '/staff', label: 'Staff', perm: 'staff.read', requiresInstitution: true },
      { to: '/guardians', label: 'Guardians', requiresInstitution: true },
      { to: '/guardian-links', label: 'My Learners & Links' },
      { to: '/pastoral', label: 'Pastoral', perm: 'pastoral.read', requiresInstitution: true },
      { to: '/discipline', label: 'Discipline', requiresInstitution: true },
    ],
  },
  {
    label: 'Campus & Vault',
    items: [
      { to: '/timetable', label: 'Timetable', requiresInstitution: true },
      { to: '/meals-gate', label: 'Meals & Gate', requiresInstitution: true },
      { to: '/transport', label: 'Transport', requiresInstitution: true },
      { to: '/boarding', label: 'Boarding', requiresInstitution: true },
      { to: '/library', label: 'Library', requiresInstitution: true },
      { to: '/vault-docs', label: 'Document Vault' },
      { to: '/exam-cards', label: 'Exam Cards', requiresInstitution: true },
    ],
  },
  {
    label: 'Connect',
    items: [
      { to: '/communications', label: 'Messages', requiresInstitution: true },
      { to: '/mail', label: 'School Email', perm: ['institution.manage', 'comms.send'], requiresInstitution: true },
      { to: '/notifications', label: 'Notifications' },
      { to: '/admissions', label: 'Admissions', perm: 'admissions.read', requiresInstitution: true },
      { to: '/inventory', label: 'Inventory', perm: 'inventory.read', requiresInstitution: true },
      { to: '/cocurricular', label: 'Co-curricular', requiresInstitution: true },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/imports', label: 'Imports', perm: 'institution.manage', requiresInstitution: true },
      { to: '/admin', label: 'Platform Admin', perm: '*' },
    ],
  },
]

function visible(items: NavItem[]): NavItem[] {
  return items.filter((i) => {
    if (i.requiresInstitution && !auth.hasInstitution) return false
    if (i.portals && !i.portals.includes(auth.portal)) return false
    if (!i.perm) return true
    const perms = Array.isArray(i.perm) ? i.perm : [i.perm]
    return perms.some((p) => auth.can(p))
  })
}
</script>

<template>
  <div>
    <div
      v-if="ui.sidebarOpen"
      class="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
      @click="ui.toggleSidebar(false)"
    />
    <aside
      class="fixed inset-y-0 left-0 z-40 flex w-64 -translate-x-full flex-col border-r border-slate-200 bg-white transition-transform lg:translate-x-0"
      :class="ui.sidebarOpen && 'translate-x-0'"
      aria-label="Primary navigation"
    >
      <div class="flex h-16 items-center gap-2 border-b border-slate-100 px-5">
        <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-sm font-black text-white">CB</span>
        <span class="text-base font-bold text-slate-900">CBCPoint</span>
      </div>
      <nav class="flex-1 overflow-y-auto px-3 py-4">
        <template v-for="g in groups" :key="g.label">
          <div v-if="visible(g.items).length" class="mb-4">
            <p class="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">{{ g.label }}</p>
            <RouterLink
              v-for="item in visible(g.items)"
              :key="item.to"
              :to="item.to"
              class="mt-0.5 block rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              active-class="!bg-brand-50 !text-brand-700"
              @click="ui.toggleSidebar(false)"
            >
              {{ item.label }}
            </RouterLink>
          </div>
        </template>
      </nav>
    </aside>
  </div>
</template>
