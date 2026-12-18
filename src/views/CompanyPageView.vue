<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

type PageSection = { title: string; paragraphs?: string[]; bullets?: string[] }
type PageStat = { value: string; label: string }
type PageHighlight = { title: string; body: string }
type PublicPage = {
  eyebrow: string
  title: string
  intro: string
  kind: 'story' | 'document'
  updated?: string
  stats?: PageStat[]
  highlights?: PageHighlight[]
  sections: PageSection[]
}

const pages: Record<string, PublicPage> = {
  about: {
    eyebrow: 'About CBCPoint',
    title: 'One connected platform for the whole school community.',
    intro:
      'CBCPoint brings academic records, attendance, communication, finance, and everyday school operations together — for school owners, staff, parents, and learners across Kenya.',
    kind: 'story',
    stats: [
      { value: 'One account', label: 'For staff, parents, and learners' },
      { value: 'KES-first', label: 'Billing in Kenyan Shillings' },
      { value: 'Kenya-built', label: 'Designed around local school workflows' },
    ],
    highlights: [
      {
        title: 'Built for the way schools work',
        body: 'Academic records, attendance, communication, finance, and school operations in one place — less switching between disconnected tools, more time supporting learning.',
      },
      {
        title: 'Role-based by design',
        body: 'Owners, staff, parents, and learners each get the access they need — with institution boundaries and careful handling of credentials throughout.',
      },
      {
        title: 'Responsibly maintained',
        body: 'Software that stays robust, secure, and professional as requirements and technology evolve — maintained by the team that built it.',
      },
    ],
    sections: [
      {
        title: 'What CBCPoint does',
        paragraphs: [
          'CBCPoint brings together academic records, attendance, communication, finance, and everyday school operations in one platform. Our goal is to help school teams spend less time switching between disconnected tools and more time supporting learning.',
        ],
        bullets: [
          'One account across the school community',
          'Tools for school owners, staff, parents, and learners',
          'Kenyan curriculum and school workflows in mind',
        ],
      },
      {
        title: 'Powered by Pansoft Technologies',
        paragraphs: [
          'CBCPoint is powered by Pansoft Technologies, a software design, development, and maintenance business registered in Kenya under business registration number BN-36S5WLAP. Pansoft also powers Housika at housika.co.ke.',
          'Founded in Kenya, Pansoft believes software should be robust, secure, and professional. We build and maintain technology to solve practical problems for the people and organisations that use it.',
        ],
      },
      {
        title: 'Designed with care',
        paragraphs: [
          'CBCPoint is designed around role-based access, institution boundaries, and careful handling of credentials. Schools remain responsible for deciding what learner and school information they enter and who is authorised to access it.',
        ],
      },
    ],
  },
  leadership: {
    eyebrow: 'Leadership',
    title: 'Guided by practical, responsible technology.',
    intro:
      'CBCPoint is powered by Pansoft Technologies, a Kenya-founded software design, development, and maintenance business.',
    kind: 'story',
    stats: [
      { value: 'BN-36S5WLAP', label: 'Kenyan business registration' },
      { value: '2 products', label: 'CBCPoint and Housika' },
      { value: '1 standard', label: 'Robust, secure, professional' },
    ],
    highlights: [
      {
        title: 'Start with real needs',
        body: 'Every feature begins with the needs of schools, families, and learners — not with technology for its own sake.',
      },
      {
        title: 'Quality includes trust',
        body: 'Privacy, security, and reliability are treated as part of product quality, not as an afterthought.',
      },
      {
        title: 'Maintain for the long term',
        body: 'Software is maintained responsibly as requirements and technology evolve, so schools can depend on it year after year.',
      },
      {
        title: 'Build from Kenya',
        body: 'Designed and maintained in Kenya, for schools and communities that need dependable tools.',
      },
    ],
    sections: [
      {
        title: 'Our direction',
        paragraphs: [
          'Pansoft’s leadership is focused on building robust, secure, and professional software that addresses real needs. CBCPoint reflects that commitment in the way it brings school communities and their everyday work together.',
        ],
      },
      {
        title: 'How we lead',
        bullets: [
          'Start with the needs of schools, families, and learners.',
          'Treat privacy, security, and reliability as part of product quality.',
          'Maintain software responsibly as requirements and technology evolve.',
          'Build from Kenya for schools and communities that need dependable tools.',
        ],
      },
      {
        title: 'Company',
        paragraphs: [
          'Pansoft Technologies is registered in Kenya under BN-36S5WLAP and also powers Housika (housika.co.ke). Individual leadership biographies are not published on this page.',
        ],
      },
    ],
  },
  privacy: {
    eyebrow: 'Privacy policy',
    title: 'Your information deserves care.',
    intro:
      'This policy explains how CBCPoint handles personal information when people use the platform. Schools may provide additional notices for their own use of CBCPoint.',
    kind: 'document',
    updated: 'Version 1 · Effective 16 December 2026',
    sections: [
      { title: 'Who is responsible', paragraphs: ['CBCPoint is powered by Pansoft Technologies (Kenya business registration BN-36S5WLAP). A school generally decides why its learner, guardian, and staff records are used and acts as the data controller for those records. Pansoft processes that information to provide and maintain CBCPoint on the school’s instructions. Pansoft acts as a controller for information used to create and secure platform accounts, provide support, and operate the service.'] },
      { title: 'Information we handle', bullets: ['Account details such as names, email addresses, phone numbers, passwords in protected form, and account security events.', 'School information such as learner, guardian, and staff details, academic records, attendance, communications, finance, and school operations entered by an institution.', 'Files and profile images that users or schools choose to upload.', 'Service and device information such as request logs, security events, and technical information needed to operate and protect the platform.', 'Payment and transaction details needed to record payments. Payment credentials are handled by the relevant payment provider or secure credential service where configured.'] },
      { title: 'Why information is used', paragraphs: ['We use information to create and manage accounts, provide school functions, verify identity, send service communications, process or record transactions, support schools, prevent fraud and abuse, protect the platform, and meet legal obligations. Schools determine the appropriate lawful basis for their processing of school records and must provide any notices or obtain any permissions required for that use.'] },
      { title: 'Children and school records', paragraphs: ['CBCPoint can contain personal information about children. Schools should only enter information they are authorised to provide and must manage parent or guardian notices and permissions required for their use of the service. Learners and parents should direct questions about a school’s use of their records to that school. Pansoft supports the school in providing the platform.'] },
      { title: 'Service providers and transfers', paragraphs: ['CBCPoint uses service providers to host, store, secure, and deliver the service, including Cloudflare and Google Cloud/Firestore, and may use payment, email, or messaging providers when those features are enabled. These providers process information only as needed for their services. Some providers may process information outside Kenya. Where a transfer is required, it must be handled with safeguards required by applicable Kenyan data protection law. We do not sell personal information.'] },
      { title: 'Security and retention', paragraphs: ['We use access controls and technical and organisational measures intended to protect information. No online system can guarantee absolute security. Information is kept for as long as needed to provide the service, meet school instructions and legal obligations, resolve disputes, maintain security records, or protect legitimate rights. Schools are responsible for their retention decisions for school records; deletion from active systems may not immediately remove copies retained in backups or where the law requires retention.'] },
      { title: 'Your choices and rights', paragraphs: ['Subject to applicable law, people may request information about the use of their personal data, access it, correct it, object to or restrict certain processing, request deletion where applicable, or withdraw consent where processing relies on consent. Contact the relevant school for records it controls. For account or platform privacy requests, contact Pansoft through the support channel provided with CBCPoint. You may also raise a complaint with Kenya’s Office of the Data Protection Commissioner.'] },
      { title: 'Changes and contact', paragraphs: ['We may update this policy when the service or applicable requirements change. The current version and effective date will appear on this page. For questions about this policy or a platform account, contact Pansoft through the CBCPoint support channel.'] },
    ],
  },
  terms: {
    eyebrow: 'Terms and conditions',
    title: 'Terms for using CBCPoint.',
    intro:
      'These terms govern access to CBCPoint, a school platform powered by Pansoft Technologies, a Kenyan registered business (BN-36S5WLAP). Creating an account means you agree to these terms.',
    kind: 'document',
    updated: 'Version 1 · Effective 16 December 2026',
    sections: [
      { title: 'Using the service', paragraphs: ['CBCPoint provides digital tools for schools and their communities, including academic, attendance, communication, finance, and school-operation features. Features may change as the service develops. You may use CBCPoint only in accordance with these terms and applicable law.'] },
      { title: 'Accounts and access', bullets: ['Provide accurate account information and keep your sign-in credentials confidential.', 'You are responsible for activity performed through your account and should promptly report suspected unauthorised access through CBCPoint support.', 'School administrators are responsible for assigning appropriate access to staff and managing accounts connected to their institution.', 'Learners under 18 must use the service with the involvement and authorisation of their parent or guardian and school, as applicable.'] },
      { title: 'School and user information', paragraphs: ['You retain your rights to information and content you submit. You permit Pansoft to host, process, and transmit that information only as needed to provide, secure, and maintain CBCPoint and as otherwise permitted by law. Schools are responsible for ensuring they have authority to submit school, staff, learner, and guardian information and for managing their data-controller obligations.'] },
      { title: 'Acceptable use', bullets: ['Do not use CBCPoint to break the law, harm another person, or access information without authorisation.', 'Do not interfere with platform security, availability, or other users’ access.', 'Do not upload malicious code or content you have no right to provide.', 'Do not misuse payment, messaging, email, file-storage, or other integrations.'] },
      { title: 'Fees and third-party services', paragraphs: ['Where fees apply, the applicable pricing and currency will be shown in the service or agreed with the school. Kenyan Shillings (KES) are the default display and billing currency where supported; a specific payment provider or written agreement may show a different currency. Third-party payment, messaging, hosting, and email services may have their own terms and availability.'] },
      { title: 'Availability and changes', paragraphs: ['We work to keep CBCPoint available and secure, but maintenance, outages, network issues, or third-party interruptions may temporarily affect access. We may update or retire features to maintain or improve the service. We will take reasonable steps to communicate material changes through the platform where appropriate.'] },
      { title: 'Suspension and termination', paragraphs: ['Access may be limited or suspended where needed to protect users, respond to a security risk, comply with law, address a material breach of these terms, or act on a school administrator’s authorised request. Contact CBCPoint support if you believe access was limited in error.'] },
      { title: 'Disclaimers and liability', paragraphs: ['CBCPoint is provided as a school-management service and does not replace a school’s professional judgment, statutory duties, record-keeping obligations, or safeguarding responsibilities. To the extent permitted by law, Pansoft is not responsible for indirect loss, unauthorised use caused by failure to protect account credentials, or interruption caused by events outside its reasonable control. Nothing in these terms limits rights or liabilities that cannot lawfully be limited.'] },
      { title: 'Governing law and updates', paragraphs: ['These terms are governed by the laws of Kenya, subject to any mandatory consumer protections that apply. We may revise these terms as the service changes. The current version and effective date will be shown here; where a material update requires renewed acceptance, CBCPoint will ask you to accept it.'] },
    ],
  },
}

const route = useRoute()
const pageKey = computed(() => String(route.meta.publicPage ?? 'about'))
const page = computed<PublicPage>(() => pages[pageKey.value] ?? pages.about!)

const navLinks = [
  { to: '/about', key: 'about', label: 'About' },
  { to: '/leadership', key: 'leadership', label: 'Leadership' },
  { to: '/privacy', key: 'privacy', label: 'Privacy' },
  { to: '/terms', key: 'terms', label: 'Terms' },
]

function sectionId(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
</script>

<template>
  <div class="min-h-screen w-full max-w-full overflow-x-clip bg-slate-50 text-slate-900">
    <header class="sticky top-0 z-20 w-full max-w-full overflow-x-clip border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div class="mx-auto flex w-full min-w-0 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <RouterLink to="/login" class="flex items-center gap-2.5">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-800 text-sm font-black text-white shadow-sm">CB</span>
          <span class="leading-tight">
            <span class="block text-base font-bold tracking-tight text-slate-900">CBCPoint</span>
            <span class="block text-[11px] font-medium text-slate-500">School community platform</span>
          </span>
        </RouterLink>
        <nav aria-label="Company pages" class="flex flex-wrap items-center gap-1 text-sm font-medium">
          <RouterLink
            v-for="link in navLinks"
            :key="link.key"
            :to="link.to"
            :class="[
              'rounded-lg px-3 py-1.5 transition',
              pageKey === link.key
                ? 'bg-brand-50 text-brand-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
            ]"
          >
            {{ link.label }}
          </RouterLink>
          <span class="mx-1 hidden h-5 w-px bg-slate-200 sm:block" aria-hidden="true" />
          <RouterLink to="/login" class="hidden rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100 sm:block">
            Sign in
          </RouterLink>
          <RouterLink
            to="/register"
            class="rounded-lg bg-brand-600 px-3.5 py-1.5 font-semibold text-white shadow-sm transition hover:bg-brand-700"
          >
            Create account
          </RouterLink>
        </nav>
      </div>
    </header>

    <main class="w-full max-w-full overflow-x-clip">
      <!-- Hero -->
      <div class="border-b border-slate-200 bg-gradient-to-b from-brand-900 via-brand-800 to-brand-700 text-white">
        <div class="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <p class="text-xs font-semibold uppercase tracking-widest text-brand-200">
            {{ page.eyebrow }}
          </p>
          <h1 class="mt-3 max-w-3xl font-display text-3xl font-bold tracking-tight sm:text-5xl">{{ page.title }}</h1>
          <p class="mt-4 max-w-2xl text-base leading-7 text-brand-100 sm:text-lg sm:leading-8">{{ page.intro }}</p>
          <p v-if="page.updated" class="mt-4 text-sm font-medium text-brand-200">{{ page.updated }}</p>
          <dl v-if="page.stats?.length" class="mt-8 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
            <div v-for="stat in page.stats" :key="stat.label" class="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <dt class="order-2 mt-1 text-xs font-medium text-brand-200">{{ stat.label }}</dt>
              <dd class="font-display text-lg font-bold text-white">{{ stat.value }}</dd>
            </div>
          </dl>
        </div>
      </div>

      <!-- Story pages: highlight cards + detail sections -->
      <div v-if="page.kind === 'story'" class="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6 sm:py-16">
        <div v-if="page.highlights?.length" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" :class="{ 'lg:grid-cols-4': (page.highlights?.length ?? 0) > 3 }">
          <article
            v-for="(card, i) in page.highlights"
            :key="card.title"
            class="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-sm font-black text-brand-700">
              {{ String(i + 1).padStart(2, '0') }}
            </span>
            <h2 class="mt-4 text-base font-bold text-slate-900">{{ card.title }}</h2>
            <p class="mt-2 text-sm leading-6 text-slate-600">{{ card.body }}</p>
          </article>
        </div>

        <div class="space-y-5">
          <section
            v-for="section in page.sections"
            :key="section.title"
            class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          >
            <h2 class="text-xl font-bold tracking-tight text-slate-900">{{ section.title }}</h2>
            <p v-for="paragraph in section.paragraphs" :key="paragraph" class="mt-3 leading-7 text-slate-600">
              {{ paragraph }}
            </p>
            <ul v-if="section.bullets?.length" class="mt-4 space-y-2.5">
              <li v-for="bullet in section.bullets" :key="bullet" class="flex gap-2.5 text-[15px] leading-7 text-slate-600">
                <span class="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                {{ bullet }}
              </li>
            </ul>
          </section>
        </div>
      </div>

      <!-- Document pages: sticky contents + numbered article -->
      <div v-else class="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div class="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside class="hidden lg:block">
            <nav aria-label="On this page" class="sticky top-24 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p class="px-2 text-xs font-bold uppercase tracking-widest text-slate-400">On this page</p>
              <ol class="mt-2 space-y-0.5">
                <li v-for="(section, i) in page.sections" :key="section.title">
                  <a
                    :href="`#${sectionId(section.title)}`"
                    class="block rounded-lg px-2 py-1.5 text-sm text-slate-600 transition hover:bg-slate-50 hover:text-brand-700"
                  >
                    <span class="mr-1.5 font-mono text-xs text-slate-400">{{ i + 1 }}.</span>{{ section.title }}
                  </a>
                </li>
              </ol>
            </nav>
          </aside>
          <article class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div class="border-b border-slate-100 bg-slate-50/60 px-6 py-4 sm:px-8">
              <p class="text-sm text-slate-500">
                {{ page.eyebrow }} · Applies to everyone who creates a CBCPoint account.
              </p>
            </div>
            <div class="divide-y divide-slate-100">
              <section v-for="(section, i) in page.sections" :id="sectionId(section.title)" :key="section.title" class="scroll-mt-24 px-6 py-7 sm:px-8">
                <h2 class="flex items-baseline gap-3 text-lg font-bold tracking-tight text-slate-900">
                  <span class="font-mono text-sm font-bold text-brand-600">{{ String(i + 1).padStart(2, '0') }}</span>
                  {{ section.title }}
                </h2>
                <p v-for="paragraph in section.paragraphs" :key="paragraph" class="mt-3 leading-7 text-slate-600">
                  {{ paragraph }}
                </p>
                <ul v-if="section.bullets?.length" class="mt-4 space-y-2.5">
                  <li v-for="bullet in section.bullets" :key="bullet" class="flex gap-2.5 text-[15px] leading-7 text-slate-600">
                    <span class="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                    {{ bullet }}
                  </li>
                </ul>
              </section>
            </div>
            <div class="border-t border-slate-100 bg-brand-50/60 px-6 py-5 sm:px-8">
              <p class="text-sm leading-6 text-brand-900">
                This page is CBCPoint's current service policy. For questions or requests, contact Pansoft
                through the support channel provided with CBCPoint.
              </p>
            </div>
          </article>
        </div>
      </div>

      <!-- CTA band -->
      <div class="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <div class="flex flex-col items-start justify-between gap-5 rounded-2xl bg-slate-900 p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 class="text-xl font-bold tracking-tight">Join your school community on CBCPoint.</h2>
            <p class="mt-1 text-sm text-slate-300">Create an account, or sign in if your school has already linked you.</p>
          </div>
          <div class="flex flex-wrap gap-3">
            <RouterLink to="/login" class="rounded-xl border border-white/20 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">
              Sign in
            </RouterLink>
            <RouterLink to="/register" class="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-brand-50">
              Create account
            </RouterLink>
          </div>
        </div>
      </div>
    </main>

    <footer class="w-full max-w-full overflow-x-clip border-t border-slate-200 bg-white">
      <div class="mx-auto grid w-full min-w-0 max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div class="flex items-center gap-2.5">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-800 text-sm font-black text-white">CB</span>
            <span class="text-base font-bold tracking-tight">CBCPoint</span>
          </div>
          <p class="mt-3 max-w-sm text-sm leading-6 text-slate-500">
            One connected platform for school owners, staff, parents, and learners across Kenya.
          </p>
        </div>
        <nav aria-label="Company">
          <p class="text-xs font-bold uppercase tracking-widest text-slate-400">Company</p>
          <ul class="mt-3 space-y-2 text-sm">
            <li><RouterLink to="/about" class="text-slate-600 hover:text-brand-700">About</RouterLink></li>
            <li><RouterLink to="/leadership" class="text-slate-600 hover:text-brand-700">Leadership</RouterLink></li>
          </ul>
        </nav>
        <nav aria-label="Legal">
          <p class="text-xs font-bold uppercase tracking-widest text-slate-400">Legal</p>
          <ul class="mt-3 space-y-2 text-sm">
            <li><RouterLink to="/privacy" class="text-slate-600 hover:text-brand-700">Privacy policy</RouterLink></li>
            <li><RouterLink to="/terms" class="text-slate-600 hover:text-brand-700">Terms and conditions</RouterLink></li>
          </ul>
        </nav>
      </div>
      <div class="border-t border-slate-100">
        <div class="mx-auto max-w-6xl px-4 py-4 text-xs text-slate-500 sm:px-6">
          © {{ new Date().getFullYear() }} CBCPoint · Powered by Pansoft Technologies, Kenya (BN-36S5WLAP)
        </div>
      </div>
    </footer>
  </div>
</template>
