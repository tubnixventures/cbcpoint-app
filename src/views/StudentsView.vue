<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useForm } from '@/composables/useForm'
import { schoolQuickLinkLearnerSchema, studentSchema } from '@/api/schemas'
import { validateKenyaLocation } from '@/data/kenyaAdmin'
import { academicsApi } from '@/api/modules/academics'
import { useResource } from '@/composables/useResource'
import { useUiStore } from '@/stores/ui'
import PageHeader from '@/components/domain/PageHeader.vue'
import KenyaLocationFields from '@/components/domain/KenyaLocationFields.vue'
import SearchBar from '@/components/domain/SearchBar.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTable from '@/components/ui/UiTable.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiAlert from '@/components/ui/UiAlert.vue'

const ui = useUiStore()
const q = ref('')
const list = useResource(() => academicsApi.students(q.value ? { q: q.value } : undefined))
const classes = useResource(() => academicsApi.structure())

const showQuickLink = ref(false)
const showEnroll = ref(false)
const savingEdit = ref(false)

const {
  values: quickValues,
  errors: quickErrors,
  submitting: linking,
  submit: submitQuickLink,
  reset: resetQuickLink,
} = useForm(schoolQuickLinkLearnerSchema, {
  birthCertificateNumber: '',
  email: '',
  admissionNumber: '',
  currentClassId: '',
  currentAcademicYearId: '',
})

const { values, errors, submitting, submit, reset } = useForm(studentSchema, {
  birthCertificateNumber: '',
  admissionNumber: '',
  fullName: '',
  email: '',
  dateOfBirth: '',
  gender: 'M',
  currentClassId: '',
  currentAcademicYearId: '',
  region: '',
  county: '',
  constituency: '',
  ward: '',
  village: '',
})

const editModal = reactive({
  open: false,
  id: '',
  fullName: '',
  admissionNumber: '',
  birthCertificateNumber: '',
  email: '',
  region: '',
  county: '',
  constituency: '',
  ward: '',
  village: '',
})
const editErrors = reactive<Record<string, string | undefined>>({})

function classOptions(): Array<{ value: string; label: string }> {
  const raw = classes.data.value?.classes
  if (!Array.isArray(raw)) return []
  return [{ value: '', label: 'Select class' }, ...raw.map((c) => ({ value: String(c.id), label: String(c.name) }))]
}

function yearOptions(): Array<{ value: string; label: string }> {
  const raw = classes.data.value?.years
  if (!Array.isArray(raw)) return []
  return [{ value: '', label: 'Select academic year' }, ...raw.map((y) => ({ value: String(y.id), label: String(y.label ?? y.name ?? y.id) }))]
}

function locationLabel(row: Record<string, unknown>): string {
  const loc = (row.location ?? {}) as Record<string, unknown>
  const parts = [row.village ?? loc.village, row.ward ?? loc.ward, row.county ?? loc.county]
    .map((v) => (v ? String(v) : ''))
    .filter(Boolean)
  return parts.length ? parts.join(', ') : '—'
}

async function quickLink() {
  await submitQuickLink(async (data) => {
    const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== '' && v !== undefined))
    const saved = await ui.runActivity(
      {
        eventName: 'Linking student',
        loadingTitle: 'Linking student…',
        loadingMessage: 'Matching learner record and linking to your school.',
        successTitle: 'Student linked',
        successMessage: 'The learner has been linked to your institution.',
        onPrimary: () => {
          showQuickLink.value = false
          resetQuickLink({
            birthCertificateNumber: '',
            email: '',
            admissionNumber: '',
            currentClassId: '',
            currentAcademicYearId: '',
          })
          void list.reload()
        },
      },
      async () => academicsApi.linkStudent(clean),
    )
    if (saved) {
      showQuickLink.value = false
      resetQuickLink({
        birthCertificateNumber: '',
        email: '',
        admissionNumber: '',
        currentClassId: '',
        currentAcademicYearId: '',
      })
      void list.reload()
    }
    return saved
  }).catch(() => null)
}

async function enroll() {
  await submit(async (data) => {
    const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== '' && v !== undefined))
    const payload = {
      ...clean,
      birthCertificateNumber: String(data.birthCertificateNumber).trim().toUpperCase(),
      location: {
        region: data.region,
        county: data.county,
        constituency: data.constituency,
        ward: data.ward,
        village: data.village,
      },
    }
    const saved = await ui.runActivity(
      {
        eventName: 'Creating learner by Birth Certificate',
        loadingTitle: 'Creating learner account…',
        loadingMessage: `Registering ${data.fullName} with birth certificate ${payload.birthCertificateNumber}.`,
        successTitle: 'Learner created',
        successMessage: `${data.fullName} is enrolled strictly with Birth Certificate ${payload.birthCertificateNumber}.`,
        onPrimary: () => {
          showEnroll.value = false
          void list.reload()
        },
      },
      async () => academicsApi.createLearnerByBirthCert(payload),
    )
    if (saved) {
      showEnroll.value = false
      reset({
        birthCertificateNumber: '',
        admissionNumber: '',
        fullName: '',
        email: '',
        dateOfBirth: '',
        gender: 'M',
        currentClassId: '',
        currentAcademicYearId: '',
        region: '',
        county: '',
        constituency: '',
        ward: '',
        village: '',
      })
      void list.reload()
    }
    return saved
  }).catch(() => null)
}

function openEdit(row: Record<string, unknown>) {
  for (const k of Object.keys(editErrors)) delete editErrors[k]
  const loc = (row.location ?? {}) as Record<string, unknown>
  editModal.id = String(row.id)
  editModal.fullName = String(row.fullName ?? '')
  editModal.admissionNumber = String(row.admissionNumber ?? '')
  editModal.birthCertificateNumber = String(row.birthCertificateNumber ?? '')
  editModal.email = String(row.email ?? '')
  editModal.region = String(row.region ?? loc.region ?? '')
  editModal.county = String(row.county ?? loc.county ?? '')
  editModal.constituency = String(row.constituency ?? loc.constituency ?? '')
  editModal.ward = String(row.ward ?? loc.ward ?? '')
  editModal.village = String(row.village ?? loc.village ?? '')
  editModal.open = true
}

const transitions = reactive({
  open: false,
  loading: false,
  error: null as string | null,
  studentId: '',
  student: {} as Record<string, unknown>,
  placement: null as Record<string, unknown> | null,
  alumni: [] as Array<Record<string, unknown>>,
  transfers: [] as Array<Record<string, unknown>>,
})
const placementForm = reactive({
  pathway: 'STEM',
  year: String(new Date().getFullYear()),
  choices: [] as Array<{ rank: number; school: string; category: string }>,
})
const placementSaving = ref(false)

async function openTransitions(row: Record<string, unknown>) {
  transitions.open = true
  transitions.loading = true
  transitions.error = null
  transitions.studentId = String(row.id)
  try {
    const data = await academicsApi.studentTransitions(String(row.id))
    transitions.student = (data.student ?? {}) as Record<string, unknown>
    transitions.placement = (transitions.student.seniorPlacement ?? null) as Record<string, unknown> | null
    transitions.alumni = (data.alumni ?? []) as Array<Record<string, unknown>>
    transitions.transfers = (data.transfers ?? []) as Array<Record<string, unknown>>
    const existing = transitions.placement
    placementForm.pathway = String(existing?.pathway ?? 'STEM')
    placementForm.year = String(existing?.year ?? new Date().getFullYear())
    const choices = (existing?.choices ?? []) as Array<Record<string, unknown>>
    placementForm.choices = choices.length
      ? choices.map((c) => ({ rank: Number(c.rank), school: String(c.school), category: String(c.category) }))
      : [{ rank: 1, school: '', category: 'C1' }]
  } catch (err) {
    transitions.error = (err as Error).message
  } finally {
    transitions.loading = false
  }
}

async function savePlacement() {
  const choices = placementForm.choices.filter((c) => c.school.trim().length >= 2)
  if (!choices.length || !/^\d{4}$/.test(placementForm.year.trim())) {
    ui.notify('error', 'Add at least one school choice and a 4-digit year.')
    return
  }
  placementSaving.value = true
  try {
    await academicsApi.updateStudent(transitions.studentId, {
      seniorPlacement: {
        pathway: placementForm.pathway,
        year: placementForm.year.trim(),
        choices: choices.map((c, i) => ({ rank: c.rank || i + 1, school: c.school.trim(), category: c.category })),
      },
    })
    ui.notify('success', 'Senior placement recorded.')
    void openTransitions({ id: transitions.studentId })
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    placementSaving.value = false
  }
}

async function saveEdit() {
  for (const k of Object.keys(editErrors)) delete editErrors[k]
  if (!editModal.birthCertificateNumber || editModal.birthCertificateNumber.trim().length < 6) {
    editErrors.birthCertificateNumber = 'Birth certificate number is required (min 6 characters)'
    ui.notify('error', 'Enter a valid birth certificate number.')
    return
  }
  const errs = validateKenyaLocation(editModal, { requireAll: true, requireVillage: true })
  if (errs.length) {
    for (const e of errs) editErrors[e.field] = e.message
    ui.notify('error', errs[0]?.message ?? 'Check location fields')
    return
  }
  savingEdit.value = true
  const saved = await ui.runActivity(
    {
      eventName: 'Updating student record',
      loadingTitle: 'Updating student record…',
      loadingMessage: `Saving updated details and home location for ${editModal.fullName}.`,
      successTitle: 'Student record updated',
      successMessage: 'Learner profile and traceability details saved.',
    },
    async () =>
      academicsApi.updateStudent(editModal.id, {
        fullName: editModal.fullName,
        admissionNumber: editModal.admissionNumber || undefined,
        birthCertificateNumber: editModal.birthCertificateNumber.trim().toUpperCase(),
        email: editModal.email || undefined,
        region: editModal.region,
        county: editModal.county,
        constituency: editModal.constituency,
        ward: editModal.ward,
        village: editModal.village,
        location: {
          region: editModal.region,
          county: editModal.county,
          constituency: editModal.constituency,
          ward: editModal.ward,
          village: editModal.village,
        },
      }),
  )
  savingEdit.value = false
  if (saved) {
    editModal.open = false
    void list.reload()
  }
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Students" subtitle="Create learners strictly by birth certificate, link existing learners, and manage home traceability.">
      <template #actions>
        <div class="flex flex-wrap gap-2">
          <UiButton variant="secondary" @click="showQuickLink = true">Link by Birth Cert / Email</UiButton>
          <UiButton variant="primary" @click="showEnroll = true">Create learner (Birth Cert)</UiButton>
        </div>
      </template>
    </PageHeader>

    <div class="max-w-md">
      <SearchBar v-model="q" placeholder="Search by name, admission no, birth cert, ward, village…"
        :loading="list.loading.value" @search="list.reload()" @clear="list.reload()" />
    </div>

    <UiCard>
      <UiTable
        :columns="[
          { key: 'birthCertificateNumber', label: 'Birth Cert' },
          { key: 'admissionNumber', label: 'Adm No' },
          { key: 'fullName', label: 'Name' },
          { key: 'location', label: 'Village / Ward / County' },
          { key: 'enrollmentStatus', label: 'Status' },
        ]"
        :rows="list.data.value ?? []"
        :loading="list.loading.value"
        :error="list.error.value"
        empty-text="No students enrolled yet."
        @retry="list.reload()"
      >
        <template #cell-location="{ row }">{{ locationLabel(row) }}</template>
        <template #cell-enrollmentStatus="{ value }">
          <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ value }}</UiBadge>
        </template>
        <template #actions="{ row }">
          <span class="flex gap-1">
            <UiButton variant="ghost" @click="openEdit(row)">Edit</UiButton>
            <UiButton variant="ghost" @click="openTransitions(row)">Transitions</UiButton>
          </span>
        </template>
      </UiTable>
    </UiCard>

    <UiModal v-if="showQuickLink" title="Link existing learner" @close="showQuickLink = false">
      <p class="mb-3 text-sm text-slate-500">
        Submit the learner's birth certificate number or email only — CBCPoint links their existing profile internally.
      </p>
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Birth certificate number" :model-value="String(quickValues.birthCertificateNumber ?? '')"
          :error="quickErrors.birthCertificateNumber" placeholder="BC12345678"
          @update:model-value="quickValues.birthCertificateNumber = $event" />
        <UiInput label="Or Email address" :model-value="String(quickValues.email ?? '')" type="email"
          :error="quickErrors.email" placeholder="learner@example.com"
          @update:model-value="quickValues.email = $event" />
        <UiInput label="Admission number (optional)" :model-value="String(quickValues.admissionNumber ?? '')"
          @update:model-value="quickValues.admissionNumber = $event" />
        <UiSelect label="Class (optional)" :model-value="String(quickValues.currentClassId ?? '')"
          :options="classOptions()" @update:model-value="quickValues.currentClassId = $event" />
        <div class="sm:col-span-2">
          <UiSelect v-if="yearOptions().length > 1" label="Academic year (optional)"
            :model-value="String(quickValues.currentAcademicYearId ?? '')" :options="yearOptions()"
            @update:model-value="quickValues.currentAcademicYearId = $event" />
          <UiInput v-else label="Academic year ID (optional)" :model-value="String(quickValues.currentAcademicYearId ?? '')"
            @update:model-value="quickValues.currentAcademicYearId = $event" />
        </div>
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showQuickLink = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="linking" @click="quickLink">Link learner</UiButton>
      </template>
    </UiModal>

    <UiModal v-if="showEnroll" title="Create learner strictly by Birth Certificate" @close="showEnroll = false">
      <UiAlert tone="info" class="mb-3">
        Institutions register new learners strictly with a valid Birth Certificate number (no phone number required; email is optional).
      </UiAlert>
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Birth certificate number" :model-value="String(values.birthCertificateNumber ?? '')"
          :error="errors.birthCertificateNumber" placeholder="e.g. BC12345678" required
          hint="Primary verified learner identity."
          @update:model-value="values.birthCertificateNumber = $event" />
        <UiInput label="Full name" :model-value="String(values.fullName ?? '')" :error="errors.fullName" required
          @update:model-value="values.fullName = $event" />
        <UiInput label="Date of birth" :model-value="String(values.dateOfBirth ?? '')" type="date" :error="errors.dateOfBirth" required
          @update:model-value="values.dateOfBirth = $event" />
        <UiSelect label="Gender" :model-value="String(values.gender ?? 'M')"
          :options="[{ value: 'M', label: 'Male' }, { value: 'F', label: 'Female' }, { value: 'Other', label: 'Other' }]"
          @update:model-value="values.gender = $event" />
        <UiSelect label="Class" :model-value="String(values.currentClassId ?? '')" :error="errors.currentClassId"
          :options="classOptions()" @update:model-value="values.currentClassId = $event" />
        <UiSelect v-if="yearOptions().length > 1" label="Academic year"
          :model-value="String(values.currentAcademicYearId ?? '')" :error="errors.currentAcademicYearId"
          :options="yearOptions()" @update:model-value="values.currentAcademicYearId = $event" />
        <UiInput v-else label="Academic year ID" :model-value="String(values.currentAcademicYearId ?? '')"
          :error="errors.currentAcademicYearId" required @update:model-value="values.currentAcademicYearId = $event" />
        <UiInput label="Admission number (optional)" :model-value="String(values.admissionNumber ?? '')" :error="errors.admissionNumber"
          @update:model-value="values.admissionNumber = $event" />
        <UiInput label="Email (optional)" :model-value="String(values.email ?? '')" type="email" :error="errors.email"
          @update:model-value="values.email = $event" />
        <div class="sm:col-span-2 border-t border-slate-200 pt-3">
          <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Student home location (Region → Ward & Village)
          </p>
          <KenyaLocationFields
            :region="String(values.region ?? '')"
            :county="String(values.county ?? '')"
            :constituency="String(values.constituency ?? '')"
            :ward="String(values.ward ?? '')"
            :village="String(values.village ?? '')"
            required
            village-required
            :errors="errors"
            @update:region="values.region = $event"
            @update:county="values.county = $event"
            @update:constituency="values.constituency = $event"
            @update:ward="values.ward = $event"
            @update:village="values.village = $event"
          />
        </div>
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="showEnroll = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="submitting" @click="enroll">Create learner</UiButton>
      </template>
    </UiModal>

    <UiModal v-if="transitions.open" title="Learner transitions" @close="transitions.open = false">
      <div v-if="transitions.loading" class="py-6 text-center text-sm text-slate-400">Loading timeline…</div>
      <div v-else-if="transitions.error" class="py-2">
        <UiAlert tone="error">{{ transitions.error }}</UiAlert>
      </div>
      <div v-else class="space-y-4">
        <div class="rounded-xl bg-slate-50 p-3 text-sm">
          <strong>{{ String(transitions.student.fullName ?? '') }}</strong>
          <span class="text-slate-500"> · {{ String(transitions.student.admissionNumber ?? '') }} · {{ String(transitions.student.enrollmentStatus ?? '') }}</span>
        </div>
        <div v-if="transitions.placement" class="rounded-xl border border-brand-200 bg-brand-50/50 p-3 text-sm">
          <p class="font-bold">Senior placement · {{ String(transitions.placement.year ?? '') }}</p>
          <p class="mt-1">Pathway: <strong>{{ String(transitions.placement.pathway ?? '') }}</strong></p>
          <ul class="mt-1 space-y-0.5 text-xs text-slate-600">
            <li v-for="ch in (transitions.placement.choices as Array<Record<string, unknown>> ?? [])" :key="String(ch.rank)">
              {{ String(ch.rank) }}. {{ String(ch.school) }} ({{ String(ch.category) }})
            </li>
          </ul>
          <p v-if="transitions.placement.placedSchool" class="mt-1 text-xs font-semibold text-brand-700">
            Placed: {{ String(transitions.placement.placedSchool) }}
          </p>
        </div>
        <div>
          <p class="text-xs font-bold uppercase tracking-widest text-slate-400">Record senior placement (Grade 9 → 10)</p>
          <div class="mt-2 grid gap-2 sm:grid-cols-2">
            <UiSelect label="Pathway" :model-value="placementForm.pathway"
              :options="['STEM', 'Social Sciences', 'Arts & Sports'].map((p) => ({ value: p, label: p }))"
              @update:model-value="placementForm.pathway = $event" />
            <UiInput label="Year" :model-value="placementForm.year" placeholder="2026"
              @update:model-value="placementForm.year = $event" />
          </div>
          <div class="mt-2 space-y-2">
            <div v-for="(ch, i) in placementForm.choices" :key="i" class="grid grid-cols-[48px_1fr_96px_32px] items-end gap-2">
              <UiInput label="Rank" :model-value="ch.rank" type="number" @update:model-value="ch.rank = Number($event)" />
              <UiInput label="School" :model-value="ch.school" @update:model-value="ch.school = $event" />
              <UiSelect label="Cat" :model-value="ch.category"
                :options="['C1', 'C2', 'C3', 'C4'].map((c) => ({ value: c, label: c }))"
                @update:model-value="ch.category = $event" />
              <UiButton variant="ghost" class="!px-2" @click="placementForm.choices.splice(i, 1)">×</UiButton>
            </div>
          </div>
          <div class="mt-2 flex flex-wrap gap-2">
            <UiButton variant="secondary" class="!px-3 !py-1.5 !text-xs" @click="placementForm.choices.push({ rank: placementForm.choices.length + 1, school: '', category: 'C1' })">+ Choice</UiButton>
            <UiButton variant="primary" class="!px-3 !py-1.5 !text-xs" :loading="placementSaving" @click="savePlacement">Save placement</UiButton>
          </div>
        </div>
        <div v-if="(transitions.alumni as unknown[]).length">
          <p class="text-xs font-bold uppercase tracking-widest text-slate-400">Previous schools</p>
          <ul class="mt-2 space-y-1.5 text-sm">
            <li v-for="a in (transitions.alumni as Array<Record<string, unknown>>)" :key="String(a.institutionId)"
              class="rounded-lg bg-slate-50 px-3 py-1.5">
              <strong>{{ String(a.institutionName) }}</strong>
              <span class="text-slate-500"> · {{ String(a.lastClassName ?? '') }} · {{ String(a.reason) }} {{ String(a.exitedAt ?? '').slice(0, 10) }}</span>
            </li>
          </ul>
        </div>
        <div v-if="(transitions.transfers as unknown[]).length">
          <p class="text-xs font-bold uppercase tracking-widest text-slate-400">Transfers</p>
          <ul class="mt-2 space-y-1.5 text-sm">
            <li v-for="t in (transitions.transfers as Array<Record<string, unknown>>)" :key="String(t.id)"
              class="rounded-lg bg-slate-50 px-3 py-1.5">
              <UiBadge :tone="String(t.status) === 'checked_in' ? 'green' : 'amber'">{{ String(t.status) }}</UiBadge>
              <span class="ml-2 text-slate-500">{{ String(t.createdAt ?? '').slice(0, 10) }}</span>
            </li>
          </ul>
        </div>
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="transitions.open = false">Close</UiButton>
      </template>
    </UiModal>

    <UiModal v-if="editModal.open" title="Edit student & location" @close="editModal.open = false">
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Birth certificate number" :model-value="editModal.birthCertificateNumber"
          :error="editErrors.birthCertificateNumber" required
          @update:model-value="editModal.birthCertificateNumber = $event" />
        <UiInput label="Full name" :model-value="editModal.fullName" required @update:model-value="editModal.fullName = $event" />
        <UiInput label="Admission number" :model-value="editModal.admissionNumber" @update:model-value="editModal.admissionNumber = $event" />
        <UiInput label="Email (optional)" :model-value="editModal.email" type="email" @update:model-value="editModal.email = $event" />
        <div class="sm:col-span-2">
          <KenyaLocationFields
            :region="editModal.region"
            :county="editModal.county"
            :constituency="editModal.constituency"
            :ward="editModal.ward"
            :village="editModal.village"
            required
            village-required
            :errors="editErrors"
            @update:region="editModal.region = $event"
            @update:county="editModal.county = $event"
            @update:constituency="editModal.constituency = $event"
            @update:ward="editModal.ward = $event"
            @update:village="editModal.village = $event"
          />
        </div>
      </div>
      <template #footer>
        <UiButton variant="ghost" @click="editModal.open = false">Cancel</UiButton>
        <UiButton variant="primary" :loading="savingEdit" @click="saveEdit">Save changes</UiButton>
      </template>
    </UiModal>
  </div>
</template>
