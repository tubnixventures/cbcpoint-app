import { z } from 'zod'
import { validateKenyaLocation } from '@/data/kenyaAdmin'

/** Shared form + payload schemas. Backend lists stay loose (passthrough). */
export const loginSchema = z
  .object({
    email: z.string().optional().or(z.literal('')),
    identifier: z.string().optional().or(z.literal('')),
    password: z.string().min(1, 'Password is required'),
  })
  .superRefine((data, ctx) => {
    const idVal = (data.identifier || data.email || '').trim()
    if (idVal.length < 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['email'],
        message: 'Enter your email, birth certificate number, or staff ID',
      })
    }
  })

export const signupRoles = ['institution', 'student', 'parent'] as const

export const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Enter your full name'),
    email: z.string().email('Enter a valid email address').optional().or(z.literal('')),
    phone: z.string().optional().or(z.literal('')),
    birthCertificateNumber: z.string().optional().or(z.literal('')),
    password: z.string().min(8, 'Password needs at least 8 characters'),
    role: z.enum(signupRoles).default('institution'),
    dateOfBirth: z.string().optional().or(z.literal('')),
    gender: z.string().optional().or(z.literal('')),
    region: z.string().optional().or(z.literal('')),
    county: z.string().optional().or(z.literal('')),
    constituency: z.string().optional().or(z.literal('')),
    ward: z.string().optional().or(z.literal('')),
    village: z.string().optional().or(z.literal('')),
    termsAccepted: z.boolean().refine((accepted) => accepted, 'You must agree to the Terms and Conditions to create an account'),
  })
  .superRefine((data, ctx) => {
    if (data.role !== 'student' && !data.email) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['email'], message: 'Email address is required' })
    }
    if (data.role === 'parent' && !data.phone) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['phone'], message: 'Phone is required for parents' })
    }
    if (data.role !== 'student' && data.phone && data.phone.length < 7) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['phone'], message: 'Enter a valid phone number' })
    }
    if (data.role === 'student') {
      if (!data.birthCertificateNumber || data.birthCertificateNumber.trim().length < 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['birthCertificateNumber'],
          message: 'Birth certificate number is required for learners',
        })
      }
      if (!data.dateOfBirth) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['dateOfBirth'], message: 'Date of birth is required for learners' })
      }
      const locErrors = validateKenyaLocation(data, { requireAll: true, requireVillage: true })
      for (const err of locErrors) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [err.field], message: err.message })
      }
    }
    if (data.gender && !['M', 'F', 'Other'].includes(data.gender)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['gender'], message: 'Pick a valid option' })
    }
  })

export const parentCreateLearnerSchema = z
  .object({
    fullName: z.string().min(2, 'Enter the learner full name'),
    birthCertificateNumber: z.string().min(4, 'Birth certificate number is required'),
    dateOfBirth: z.string().min(4, 'Date of birth is required'),
    gender: z.enum(['M', 'F', 'Other']).default('M'),
    email: z.string().email('Enter a valid email address').optional().or(z.literal('')),
    password: z.string().min(8, 'Password needs at least 8 characters'),
    relationship: z.enum(['father', 'mother', 'guardian']).default('guardian'),
    region: z.string().min(1, 'Select a region'),
    county: z.string().min(1, 'Select a county'),
    constituency: z.string().min(1, 'Select a constituency'),
    ward: z.string().min(1, 'Select a ward'),
    village: z.string().min(2, 'Village is required for learner safety and traceability'),
  })
  .superRefine((data, ctx) => {
    const locErrors = validateKenyaLocation(data, { requireAll: true, requireVillage: true })
    for (const err of locErrors) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [err.field], message: err.message })
    }
  })

export const schoolQuickLinkLearnerSchema = z
  .object({
    birthCertificateNumber: z.string().optional().or(z.literal('')),
    email: z.string().email('Enter a valid email address').optional().or(z.literal('')),
    admissionNumber: z.string().optional().or(z.literal('')),
    currentClassId: z.string().optional().or(z.literal('')),
    currentAcademicYearId: z.string().optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (!data.birthCertificateNumber?.trim() && !data.email?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['birthCertificateNumber'],
        message: 'Enter the learner birth certificate number or email',
      })
    }
  })

export const secretSubmissionSchema = z.object({
  provider: z.string().min(2, 'Pick a provider'),
  secretType: z.string().min(2, 'Pick a secret type'),
  value: z.string().min(4, 'Paste the secret value'),
  environment: z.string().min(2).default('production'),
})

export const GATEWAY_SECRET_TYPES: Record<string, string[]> = {
  mpesa: ['consumer-key', 'consumer-secret', 'passkey', 'c2b-secret', 'shortcode'],
  paystack: ['secret-key', 'webhook-secret', 'public-key'],
  bank: ['api-key', 'webhook-secret', 'account-number'],
}

export const paymentSettingsSchema = z.object({
  mpesaShortcode: z.string().min(4).max(20).optional().or(z.literal('')),
  mpesaEnvironment: z.enum(['sandbox', 'production']).optional(),
  paystackPublicKey: z.string().min(6).max(120).optional().or(z.literal('')),
  callbackBaseUrl: z.string().url('Enter a valid URL').optional().or(z.literal('')),
  allowPartialPayments: z.boolean().optional(),
  autoAllocateOldestInvoices: z.boolean().optional(),
  requireMakerCheckerForManual: z.boolean().optional(),
})

export const onboardInstitutionSchema = z.object({
  name: z.string().min(2, 'School name is required'),
  registrationNumber: z.string().min(2, 'Registration number is required'),
  category: z.string().min(2),
  countyOrState: z.string().min(2, 'County is required'),
  town: z.string().min(2, 'Town is required'),
  address: z.string().min(2, 'Address is required'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().min(7, 'Enter a valid phone number'),
})

const birthCertRegex = /^[A-Za-z0-9/-]{6,30}$/

export const studentSchema = z
  .object({
    birthCertificateNumber: z
      .string()
      .trim()
      .min(6, 'Birth certificate number is required (min 6 characters)')
      .regex(birthCertRegex, 'Enter a valid birth certificate number (letters, numbers, or - / only)'),
    admissionNumber: z.string().trim().optional().or(z.literal('')),
    fullName: z.string().trim().min(2, 'Full name is required'),
    email: z.string().email('Enter a valid email address').optional().or(z.literal('')),
    dateOfBirth: z.string().min(4, 'Date of birth is required'),
    gender: z.enum(['M', 'F', 'Other']),
    currentClassId: z.string().min(2, 'Pick a class'),
    currentAcademicYearId: z.string().min(2, 'Pick an academic year'),
    region: z.string().min(1, 'Select a region'),
    county: z.string().min(1, 'Select a county'),
    constituency: z.string().min(1, 'Select a constituency'),
    ward: z.string().min(1, 'Select a ward'),
    village: z.string().min(2, 'Village is required for learner safety and traceability'),
  })
  .superRefine((data, ctx) => {
    const locErrors = validateKenyaLocation(data, { requireAll: true, requireVillage: true })
    for (const err of locErrors) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [err.field], message: err.message })
    }
  })

export const invoiceSchema = z.object({
  studentId: z.string().min(2, 'Pick a student'),
  amount: z.coerce.number().positive('Amount must be positive'),
  currency: z.string().length(3).default('KES'),
  dueDate: z.string().min(4, 'Due date is required'),
  description: z.string().min(2, 'Describe the charge'),
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type SecretSubmissionInput = z.infer<typeof secretSubmissionSchema>
