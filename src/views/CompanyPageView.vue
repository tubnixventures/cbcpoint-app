<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

type PageSection = { title: string; paragraphs?: string[]; bullets?: string[] }
type PublicPage = { eyebrow: string; title: string; intro: string; sections: PageSection[] }

const route = useRoute()
const pages: Record<string, PublicPage> = {
  about: {
    eyebrow: 'About CBCPoint',
    title: 'A better connected school community.',
    intro: 'CBCPoint brings school operations and communication together for schools, parents, learners and staff across Kenya.',
    sections: [
      { title: 'Built for the way schools work', paragraphs: ['CBCPoint brings together academic records, attendance, communication, finance and everyday school operations in one platform. Our goal is to help school teams spend less time switching between disconnected tools and more time supporting learning.'], bullets: ['One account across the school community', 'Tools for school owners, staff, parents and learners', 'Kenyan curriculum and school workflows in mind'] },
      { title: 'Powered by Pansoft Technologies', paragraphs: ['CBCPoint is powered by Pansoft Technologies, a software design, development and maintenance business registered in Kenya under business registration number BN-36S5WLAP. Pansoft also powers Housika at housika.co.ke.', 'Founded in Kenya, Pansoft believes software should be robust, secure and professional. We build and maintain technology to solve practical problems for the people and organisations that use it.'] },
      { title: 'Designed with care', paragraphs: ['CBCPoint is designed around role-based access, institution boundaries and careful handling of credentials. Schools remain responsible for deciding what learner and school information they enter and who is authorised to access it.'] },
    ],
  },
  leadership: {
    eyebrow: 'Leadership',
    title: 'Guided by practical, responsible technology.',
    intro: 'CBCPoint is powered by Pansoft Technologies, a Kenya-founded software design, development and maintenance business.',
    sections: [
      { title: 'Our direction', paragraphs: ['Pansoft’s leadership is focused on building robust, secure and professional software that addresses real needs. CBCPoint reflects that commitment in the way it brings school communities and their everyday work together.'] },
      { title: 'How we lead', bullets: ['Start with the needs of schools, families and learners.', 'Treat privacy, security and reliability as part of product quality.', 'Maintain software responsibly as requirements and technology evolve.', 'Build from Kenya for schools and communities that need dependable tools.'] },
      { title: 'Company', paragraphs: ['Pansoft Technologies is registered in Kenya under BN-36S5WLAP and also powers Housika (housika.co.ke). Individual leadership biographies are not published on this page.'] },
    ],
  },
  privacy: {
    eyebrow: 'Privacy policy · v1 · 16 December 2026',
    title: 'Your information deserves care.',
    intro: 'This policy explains how CBCPoint handles personal information when people use the platform. Schools may provide additional notices for their own use of CBCPoint.',
    sections: [
      { title: 'Who is responsible', paragraphs: ['CBCPoint is powered by Pansoft Technologies (Kenya business registration BN-36S5WLAP). A school generally decides why its learner, guardian and staff records are used and acts as the data controller for those records. Pansoft processes that information to provide and maintain CBCPoint on the school’s instructions. Pansoft acts as a controller for information used to create and secure platform accounts, provide support and operate the service.'] },
      { title: 'Information we handle', bullets: ['Account details such as names, email addresses, phone numbers, passwords in protected form and account security events.', 'School information such as learner, guardian and staff details, academic records, attendance, communications, finance and school operations entered by an institution.', 'Files and profile images that users or schools choose to upload.', 'Service and device information such as request logs, security events and technical information needed to operate and protect the platform.', 'Payment and transaction details needed to record payments. Payment credentials are handled by the relevant payment provider or secure credential service where configured.'] },
      { title: 'Why information is used', paragraphs: ['We use information to create and manage accounts, provide school functions, verify identity, send service communications, process or record transactions, support schools, prevent fraud and abuse, protect the platform, and meet legal obligations. Schools determine the appropriate lawful basis for their processing of school records and must provide any notices or obtain any permissions required for that use.'] },
      { title: 'Children and school records', paragraphs: ['CBCPoint can contain personal information about children. Schools should only enter information they are authorised to provide and must manage parent or guardian notices and permissions required for their use of the service. Learners and parents should direct questions about a school’s use of their records to that school. Pansoft supports the school in providing the platform.'] },
      { title: 'Service providers and transfers', paragraphs: ['CBCPoint uses service providers to host, store, secure and deliver the service, including Cloudflare and Google Cloud/Firestore, and may use payment, email or messaging providers when those features are enabled. These providers process information only as needed for their services. Some providers may process information outside Kenya. Where a transfer is required, it must be handled with safeguards required by applicable Kenyan data protection law. We do not sell personal information.'] },
      { title: 'Security and retention', paragraphs: ['We use access controls and technical and organisational measures intended to protect information. No online system can guarantee absolute security. Information is kept for as long as needed to provide the service, meet school instructions and legal obligations, resolve disputes, maintain security records or protect legitimate rights. Schools are responsible for their retention decisions for school records; deletion from active systems may not immediately remove copies retained in backups or where the law requires retention.'] },
      { title: 'Your choices and rights', paragraphs: ['Subject to applicable law, people may request information about the use of their personal data, access it, correct it, object to or restrict certain processing, request deletion where applicable, or withdraw consent where processing relies on consent. Contact the relevant school for records it controls. For account or platform privacy requests, contact Pansoft through the support channel provided with CBCPoint. You may also raise a complaint with Kenya’s Office of the Data Protection Commissioner.'] },
      { title: 'Changes and contact', paragraphs: ['We may update this policy when the service or applicable requirements change. The current version and effective date will appear on this page. For questions about this policy or a platform account, contact Pansoft through the CBCPoint support channel.'] },
    ],
  },
  terms: {
    eyebrow: 'Terms and conditions · v1 · 16 December 2026',
    title: 'Terms for using CBCPoint.',
    intro: 'These terms govern access to CBCPoint, a school platform powered by Pansoft Technologies, a Kenyan registered business (BN-36S5WLAP). Creating an account means you agree to these terms.',
    sections: [
      { title: 'Using the service', paragraphs: ['CBCPoint provides digital tools for schools and their communities, including academic, attendance, communication, finance and school-operation features. Features may change as the service develops. You may use CBCPoint only in accordance with these terms and applicable law.'] },
      { title: 'Accounts and access', bullets: ['Provide accurate account information and keep your sign-in credentials confidential.', 'You are responsible for activity performed through your account and should promptly report suspected unauthorised access through CBCPoint support.', 'School administrators are responsible for assigning appropriate access to staff and managing accounts connected to their institution.', 'Learners under 18 must use the service with the involvement and authorisation of their parent or guardian and school, as applicable.'] },
      { title: 'School and user information', paragraphs: ['You retain your rights to information and content you submit. You permit Pansoft to host, process and transmit that information only as needed to provide, secure and maintain CBCPoint and as otherwise permitted by law. Schools are responsible for ensuring they have authority to submit school, staff, learner and guardian information and for managing their data-controller obligations.'] },
      { title: 'Acceptable use', bullets: ['Do not use CBCPoint to break the law, harm another person, or access information without authorisation.', 'Do not interfere with platform security, availability or other users’ access.', 'Do not upload malicious code or content you have no right to provide.', 'Do not misuse payment, messaging, email, file-storage or other integrations.'] },
      { title: 'Fees and third-party services', paragraphs: ['Where fees apply, the applicable pricing and currency will be shown in the service or agreed with the school. Kenyan Shillings (KES) are the default display and billing currency where supported; a specific payment provider or written agreement may show a different currency. Third-party payment, messaging, hosting and email services may have their own terms and availability.'] },
      { title: 'Availability and changes', paragraphs: ['We work to keep CBCPoint available and secure, but maintenance, outages, network issues or third-party interruptions may temporarily affect access. We may update or retire features to maintain or improve the service. We will take reasonable steps to communicate material changes through the platform where appropriate.'] },
      { title: 'Suspension and termination', paragraphs: ['Access may be limited or suspended where needed to protect users, respond to a security risk, comply with law, address a material breach of these terms or act on a school administrator’s authorised request. Contact CBCPoint support if you believe access was limited in error.'] },
      { title: 'Disclaimers and liability', paragraphs: ['CBCPoint is provided as a school-management service and does not replace a school’s professional judgment, statutory duties, record-keeping obligations or safeguarding responsibilities. To the extent permitted by law, Pansoft is not responsible for indirect loss, unauthorised use caused by failure to protect account credentials, or interruption caused by events outside its reasonable control. Nothing in these terms limits rights or liabilities that cannot lawfully be limited.'] },
      { title: 'Governing law and updates', paragraphs: ['These terms are governed by the laws of Kenya, subject to any mandatory consumer protections that apply. We may revise these terms as the service changes. The current version and effective date will be shown here; where a material update requires renewed acceptance, CBCPoint will ask you to accept it.'] },
    ],
  },
}

const page = computed<PublicPage>(() => pages[String(route.meta.publicPage)] ?? pages.about!)
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900">
    <header class="border-b border-slate-200 bg-white">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <RouterLink to="/login" class="flex items-center gap-2 text-lg font-bold text-slate-900">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-sm font-black text-white">CB</span>
          CBCPoint
        </RouterLink>
        <nav aria-label="Company pages" class="flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium text-slate-600">
          <RouterLink to="/about" class="hover:text-brand-700">About</RouterLink>
          <RouterLink to="/leadership" class="hover:text-brand-700">Leadership</RouterLink>
          <RouterLink to="/privacy" class="hover:text-brand-700">Privacy</RouterLink>
          <RouterLink to="/terms" class="hover:text-brand-700">Terms</RouterLink>
        </nav>
      </div>
    </header>

    <main class="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <p class="text-sm font-semibold uppercase tracking-wide text-brand-700">{{ page.eyebrow }}</p>
      <h1 class="mt-3 max-w-3xl text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl">{{ page.title }}</h1>
      <p class="mt-5 max-w-3xl text-lg leading-8 text-slate-600">{{ page.intro }}</p>

      <div class="mt-10 space-y-5">
        <section v-for="section in page.sections" :key="section.title" class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 class="text-xl font-semibold text-slate-900">{{ section.title }}</h2>
          <p v-for="paragraph in section.paragraphs" :key="paragraph" class="mt-3 leading-7 text-slate-600">{{ paragraph }}</p>
          <ul v-if="section.bullets?.length" class="mt-4 list-disc space-y-2 pl-5 leading-7 text-slate-600">
            <li v-for="bullet in section.bullets" :key="bullet">{{ bullet }}</li>
          </ul>
        </section>
      </div>

      <div v-if="page === pages.terms || page === pages.privacy" class="mt-8 rounded-xl bg-brand-50 p-4 text-sm leading-6 text-brand-900">
        This page is provided as CBCPoint’s current service policy. For questions or requests, contact Pansoft through the support channel provided with CBCPoint.
      </div>
    </main>

    <footer class="border-t border-slate-200 bg-white">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500 sm:px-6">
        <span>© {{ new Date().getFullYear() }} CBCPoint · Powered by Pansoft Technologies, Kenya (BN-36S5WLAP)</span>
        <RouterLink to="/register" class="font-semibold text-brand-700 hover:underline">Create an account</RouterLink>
      </div>
    </footer>
  </div>
</template>
