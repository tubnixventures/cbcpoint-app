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
  admissionNumber: '',
  fullName: '',
  birthCertificateNumber: '',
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
  try {
    const saved = await submitQuickLink(async (data) => {
      const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== '' && v !== undefined))
      return academicsApi.linkStudent(clean)
    })
    if (saved) {
      ui.notify('success', 'Learner linked to school')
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
  } catch (err) {
    ui.notify('error', (err as Error).message)
  }
}

async function enroll() {
  try {
    const saved = await submit(async (data) => {
      const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== '' && v !== undefined))
      return academicsApi.enrollStudent({
        ...clean,
        location: {
          region: data.region,
          county: data.county,
          constituency: data.constituency,
          ward: data.ward,
          village: data.village,
        },
      })
    })
    if (saved) {
      ui.notify('success', 'Student enrolled')
      showEnroll.value = false
      reset({
        admissionNumber: '',
        fullName: '',
        birthCertificateNumber: '',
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
  } catch (err) {
    ui.notify('error', (err as Error).message)
  }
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

async function saveEdit() {
  for (const k of Object.keys(editErrors)) delete editErrors[k]
  const errs = validateKenyaLocation(editModal, { requireAll: true, requireVillage: true })
  if (errs.length) {
    for (const e of errs) editErrors[e.field] = e.message
    ui.notify('error', errs[0]?.message ?? 'Check location fields')
    return
  }
  savingEdit.value = true
  try {
    await academicsApi.updateStudent(editModal.id, {
      fullName: editModal.fullName,
      admissionNumber: editModal.admissionNumber || undefined,
      birthCertificateNumber: editModal.birthCertificateNumber || undefined,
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
    })
    ui.notify('success', 'Student record & location updated')
    editModal.open = false
    void list.reload()
  } catch (err) {
    ui.notify('error', (err as Error).message)
  } finally {
    savingEdit.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Students" subtitle="Enrolled learners, quick linking by birth certificate or email, and home traceability.">
      <template #actions>
        <div class="flex flex-wrap gap-2">
          <UiButton variant="secondary" @click="showQuickLink = true">Link by Birth Cert / Email</UiButton>
          <UiButton variant="primary" @click="showEnroll = true">Enroll new student</UiButton>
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
          { key: 'admissionNumber', label: 'Adm No' },
          { key: 'fullName', label: 'Name' },
          { key: 'birthCertificateNumber', label: 'Birth Cert' },
          { key: 'location', label: 'Village / Ward / County' },
          { key: 'enrollmentStatus', label: 'Status' },
        ]"
        :rows="list.data.value ?? []"
        :loading="list.loading.value"
        empty-text="No students enrolled yet."
      >
        <template #cell-location="{ row }">{{ locationLabel(row) }}</template>
        <template #cell-enrollmentStatus="{ value }">
          <UiBadge :tone="value === 'active' ? 'green' : 'slate'">{{ value }}</UiBadge>
        </template>
        <template #actions="{ row }">
          <UiButton variant="ghost" @click="openEdit(row)">Edit</UiButton>
        </template>
      </UiTable>
    </UiCard>

    <UiModal v-if="showQuickLink" title="Add learner by Birth Certificate or Email" @close="showQuickLink = false">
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

    <UiModal v-if="showEnroll" title="Enroll student" @close="showEnroll = false">
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Admission number" :model-value="String(values.admissionNumber ?? '')" :error="errors.admissionNumber" required
          @update:model-value="values.admissionNumber = $event" />
        <UiInput label="Full name" :model-value="String(values.fullName ?? '')" :error="errors.fullName" required
          @update:model-value="values.fullName = $event" />
        <UiInput label="Birth certificate number" :model-value="String(values.birthCertificateNumber ?? '')"
          :error="errors.birthCertificateNumber" required @update:model-value="values.birthCertificateNumber = $event" />
        <UiInput label="Email (optional)" :model-value="String(values.email ?? '')" type="email" :error="errors.email"
          @update:model-value="values.email = $event" />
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
        <div class="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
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
        <UiButton variant="primary" :loading="submitting" @click="enroll">Enroll</UiButton>
      </template>
    </UiModal>

    <UiModal v-if="editModal.open" title="Edit student & location" @close="editModal.open = false">
      <div class="grid gap-3 sm:grid-cols-2">
        <UiInput label="Full name" :model-value="editModal.fullName" required @update:model-value="editModal.fullName = $event" />
        <UiInput label="Admission number" :model-value="editModal.admissionNumber" @update:model-value="editModal.admissionNumber = $event" />
        <UiInput label="Birth certificate number" :model-value="editModal.birthCertificateNumber"
          @update:model-value="editModal.birthCertificateNumber = $event" />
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
