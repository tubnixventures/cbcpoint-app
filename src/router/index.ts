import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useInstitutionStore } from '@/stores/institution'
import { useUiStore } from '@/stores/ui'

const appRoutes: RouteRecordRaw[] = [
  { path: 'dashboard', name: 'dashboard', component: () => import('@/views/DashboardView.vue') },
  { path: 'profile', name: 'profile', component: () => import('@/views/ProfileView.vue') },
  { path: 'institution', name: 'institution', component: () => import('@/views/InstitutionView.vue') },
  { path: 'branches', name: 'branches', component: () => import('@/views/BranchesView.vue') },
  { path: 'access', name: 'access', component: () => import('@/views/AccessView.vue') },
  { path: 'payment-settings', name: 'payment-settings', component: () => import('@/views/PaymentSettingsView.vue'), meta: { feature: 'fees' } },
  { path: 'secret-keys', name: 'secret-keys', component: () => import('@/views/SecretKeysView.vue'), meta: { feature: 'fees' } },
  { path: 'academics', name: 'academics', component: () => import('@/views/AcademicsView.vue') },
  { path: 'students', name: 'students', component: () => import('@/views/StudentsView.vue') },
  { path: 'attendance', name: 'attendance', component: () => import('@/views/AttendanceView.vue') },
  { path: 'assignments', name: 'assignments', component: () => import('@/views/AssignmentsView.vue') },
  { path: 'examinations', name: 'examinations', component: () => import('@/views/ExaminationsView.vue') },
  { path: 'results', name: 'results', component: () => import('@/views/ResultsView.vue') },
  { path: 'certificates', name: 'certificates', component: () => import('@/views/CertificatesView.vue') },
  { path: 'transfers', name: 'transfers', component: () => import('@/views/TransfersView.vue') },
  { path: 'finance', name: 'finance', component: () => import('@/views/FinanceView.vue'), meta: { feature: 'fees' } },
  { path: 'billing', name: 'billing', component: () => import('@/views/BillingView.vue') },
  { path: 'payments', name: 'payments', component: () => import('@/views/PaymentsView.vue'), meta: { feature: 'fees' } },
  { path: 'payroll', name: 'payroll', component: () => import('@/views/PayrollView.vue'), meta: { feature: 'payroll' } },
  { path: 'staff', name: 'staff', component: () => import('@/views/StaffView.vue') },
  { path: 'guardians', name: 'guardians', component: () => import('@/views/GuardiansView.vue') },
  { path: 'guardian-links', name: 'guardian-links', component: () => import('@/views/GuardianLinksView.vue') },
  { path: 'mail', name: 'mail', component: () => import('@/views/MailboxesView.vue') },
  { path: 'mail/:mailboxId', name: 'mailbox', component: () => import('@/views/MailView.vue') },
  { path: 'pastoral', name: 'pastoral', component: () => import('@/views/PastoralView.vue'), meta: { feature: 'pastoral' } },
  { path: 'discipline', name: 'discipline', component: () => import('@/views/DisciplineView.vue'), meta: { feature: 'discipline' } },
  { path: 'timetable', name: 'timetable', component: () => import('@/views/TimetableView.vue') },
  { path: 'meals-gate', name: 'meals-gate', component: () => import('@/views/MealsGateView.vue'), meta: { feature: 'meals' } },
  { path: 'transport', name: 'transport', component: () => import('@/views/TransportView.vue'), meta: { feature: 'transport' } },
  { path: 'boarding', name: 'boarding', component: () => import('@/views/BoardingView.vue'), meta: { feature: 'boarding' } },
  { path: 'library', name: 'library', component: () => import('@/views/LibraryView.vue'), meta: { feature: 'library' } },
  { path: 'vault-docs', name: 'vault-docs', component: () => import('@/views/VaultDocsView.vue') },
  { path: 'exam-cards', name: 'exam-cards', component: () => import('@/views/ExamCardsView.vue') },
  { path: 'communications', name: 'communications', component: () => import('@/views/CommunicationsView.vue') },
  { path: 'notifications', name: 'notifications', component: () => import('@/views/NotificationsView.vue') },
  { path: 'admissions', name: 'admissions', component: () => import('@/views/AdmissionsView.vue'), meta: { feature: 'admissions' } },
  { path: 'inventory', name: 'inventory', component: () => import('@/views/InventoryView.vue'), meta: { feature: 'inventory' } },
  { path: 'cocurricular', name: 'cocurricular', component: () => import('@/views/CocurricularView.vue'), meta: { feature: 'cocurricular' } },
  { path: 'calendar', name: 'calendar', component: () => import('@/views/CalendarView.vue'), meta: { feature: 'calendar' } },
  { path: 'imports', name: 'imports', component: () => import('@/views/ImportsView.vue') },
  { path: 'admin', name: 'admin', component: () => import('@/views/AdminView.vue') },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/dashboard' },
    { path: '/about', name: 'about', component: () => import('@/views/CompanyPageView.vue'), meta: { publicPage: 'about' } },
    { path: '/privacy', name: 'privacy', component: () => import('@/views/CompanyPageView.vue'), meta: { publicPage: 'privacy' } },
    { path: '/terms', name: 'terms', component: () => import('@/views/CompanyPageView.vue'), meta: { publicPage: 'terms' } },
    { path: '/leadership', name: 'leadership', component: () => import('@/views/CompanyPageView.vue'), meta: { publicPage: 'leadership' } },
    {
      path: '/',
      component: () => import('@/components/layout/AuthLayout.vue'),
      children: [
        { path: 'login', name: 'login', component: () => import('@/views/LoginView.vue'), meta: { guest: true } },
        { path: 'register', name: 'register', component: () => import('@/views/RegisterView.vue'), meta: { guest: true } },
        { path: 'verify-email', name: 'verify-email', component: () => import('@/views/VerifyEmailView.vue'), meta: { guest: true } },
        { path: 'password-reset', name: 'password-reset', component: () => import('@/views/PasswordResetView.vue'), meta: { guest: true } },
        { path: 'mfa', name: 'mfa', component: () => import('@/views/MfaView.vue'), meta: { guest: true } },
        { path: 'onboard-school', name: 'onboard-school', component: () => import('@/views/OnboardSchoolView.vue'), meta: { guest: true } },
        { path: 'link-child', name: 'link-child', component: () => import('@/views/LinkChildView.vue'), meta: { guest: true } },
        { path: 'subscription', name: 'subscription', component: () => import('@/views/SubscriptionView.vue'), meta: { guest: true, billingOk: true } },
      ],
    },
    {
      path: '/',
      component: () => import('@/components/layout/AppShell.vue'),
      meta: { requiresAuth: true },
      children: appRoutes,
    },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.bootstrap()
  if (to.meta.requiresAuth && !auth.isAuthenticated) return { name: 'login', query: { redirect: to.fullPath } }
  if (to.meta.guest && !to.meta.billingOk && auth.isAuthenticated) return { name: 'dashboard' }
  const feature = to.meta.feature as string | undefined
  if (feature && auth.isAuthenticated && auth.hasInstitution) {
    const inst = useInstitutionStore()
    await inst.fetchModules()
    if (!inst.hasModule(feature)) {
      useUiStore().notify('info', 'Your school has not enabled this section yet.')
      return { name: 'dashboard' }
    }
  }
  return true
})

export default router
