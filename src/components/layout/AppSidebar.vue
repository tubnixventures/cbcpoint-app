<script setup lang="ts">
import { onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { lockBodyScroll } from '@/composables/useScrollLock'
import { useAuthStore } from '@/stores/auth'
import { useInstitutionStore } from '@/stores/institution'
import { useUiStore } from '@/stores/ui'
import AppLogo from '@/components/ui/AppLogo.vue'

const auth = useAuthStore()
const ui = useUiStore()
const router = useRouter()
const inst = useInstitutionStore()
void inst.fetchModules()

let unlockSidebarScroll: (() => void) | null = null

watch(
  () => ui.sidebarOpen,
  (isOpen) => {
    if (isOpen && !unlockSidebarScroll) {
      unlockSidebarScroll = lockBodyScroll()
    } else if (!isOpen && unlockSidebarScroll) {
      unlockSidebarScroll()
      unlockSidebarScroll = null
    }
  },
)

onUnmounted(() => {
  unlockSidebarScroll?.()
  unlockSidebarScroll = null
})

async function logout() {
  ui.toggleSidebar(false)
  await auth.logout()
  void router.push({ name: 'login' })
}

interface NavItem {
  to: string
  label: string
  perm?: string | string[]
  portals?: string[]
  requiresInstitution?: boolean
  feature?: string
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
      { to: '/payment-settings', label: 'Payment Settings', perm: 'institution.manage', requiresInstitution: true, feature: 'fees' },
      { to: '/secret-keys', label: 'Secret Keys', perm: 'institution.manage', requiresInstitution: true, feature: 'fees' },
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
      { to: '/finance', label: 'Finance', perm: 'finance.read', requiresInstitution: true, feature: 'fees' },
      { to: '/payments', label: 'Payments', perm: 'payments.record', requiresInstitution: true, feature: 'fees' },
      { to: '/payroll', label: 'Payroll', perm: 'payroll.read', requiresInstitution: true, feature: 'payroll' },
      { to: '/billing', label: 'Platform Bill', perm: ['institution.manage', 'finance.read'], requiresInstitution: true },
    ],
  },
  {
    label: 'People',
    items: [
      { to: '/staff', label: 'Staff', perm: 'staff.read', requiresInstitution: true },
      { to: '/guardians', label: 'Guardians', requiresInstitution: true },
      { to: '/guardian-links', label: 'My Learners & Links' },
      { to: '/pastoral', label: 'Pastoral', perm: 'pastoral.read', requiresInstitution: true, feature: 'pastoral' },
      { to: '/discipline', label: 'Discipline', requiresInstitution: true, feature: 'discipline' },
    ],
  },
  {
    label: 'Campus & Vault',
    items: [
      { to: '/timetable', label: 'Timetable', requiresInstitution: true },
      { to: '/meals-gate', label: 'Meals & Gate', requiresInstitution: true, feature: 'meals' },
      { to: '/transport', label: 'Transport', requiresInstitution: true, feature: 'transport' },
      { to: '/boarding', label: 'Boarding', requiresInstitution: true, feature: 'boarding' },
      { to: '/library', label: 'Library', requiresInstitution: true, feature: 'library' },
      { to: '/vault-docs', label: 'Document Vault' },
      { to: '/exam-cards', label: 'Exam Cards', requiresInstitution: true },
    ],
  },
  {
    label: 'Connect',
    items: [
      { to: '/communications', label: 'Chats', requiresInstitution: true },
      { to: '/calls', label: 'Contacts & Calls', requiresInstitution: true },
      { to: '/friends', label: 'Friends', requiresInstitution: true },
      { to: '/clubs', label: 'Clubs & Societies', requiresInstitution: true },
      { to: '/debates', label: 'Debates', requiresInstitution: true },
      { to: '/mail', label: 'School Email', perm: ['institution.manage', 'comms.send'], requiresInstitution: true },
      { to: '/notifications', label: 'Notifications' },
      { to: '/calendar', label: 'Calendar', requiresInstitution: true, feature: 'calendar' },
      { to: '/admissions', label: 'Admissions', perm: 'admissions.read', requiresInstitution: true, feature: 'admissions' },
      { to: '/inventory', label: 'Inventory', perm: 'inventory.read', requiresInstitution: true, feature: 'inventory' },
      { to: '/cocurricular', label: 'Co-curricular', requiresInstitution: true, feature: 'cocurricular' },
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
    if (i.feature && !inst.hasModule(i.feature)) return false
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
      class="fixed inset-0 z-30 bg-slate-900/40 touch-none lg:hidden"
      @click="ui.toggleSidebar(false)"
    />
    <aside
      class="fixed inset-y-0 left-0 z-40 flex w-64 max-w-[85vw] flex-col border-r border-slate-200 bg-white transition-transform lg:visible lg:translate-x-0 lg:pointer-events-auto"
      :class="ui.sidebarOpen ? 'visible translate-x-0 pointer-events-auto' : 'invisible -translate-x-full pointer-events-none'"
      aria-label="Primary navigation"
    >
      <div class="flex h-14 items-center gap-2.5 border-b border-slate-200/80 px-5">
        <AppLogo :size="32" />
        <span class="font-display text-base font-bold tracking-tight text-slate-900">CBCPoint</span>
      </div>
      <nav class="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y px-3 py-4">
        <template v-for="g in groups" :key="g.label">
          <div v-if="visible(g.items).length" class="mb-5">
            <p class="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{{ g.label }}</p>
            <RouterLink
              v-for="item in visible(g.items)"
              :key="item.to"
              :to="item.to"
              class="mt-0.5 block rounded-lg px-2.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100/80 hover:text-slate-900"
              active-class="!bg-brand-50 !font-semibold !text-brand-700"
              @click="ui.toggleSidebar(false)"
            >
              {{ item.label }}
            </RouterLink>
          </div>
        </template>
      </nav>
      <div class="border-t border-slate-200/80 p-3 sm:hidden">
        <button class="btn-secondary w-full" @click="logout">Sign out</button>
      </div>
    </aside>
  </div>
</template>
