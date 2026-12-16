import { z } from 'zod'

/** Shared form + payload schemas. Backend lists stay loose (passthrough). */
export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address').optional(),
  identifier: z.string().min(3).optional(),
  password: z.string().min(1, 'Password is required'),
})

export const signupRoles = ['institution', 'student', 'parent'] as const

export const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Enter your full name'),
    email: z.string().email('Enter a valid email address'),
    phone: z.string().optional().or(z.literal('')),
    password: z.string().min(8, 'Password needs at least 8 characters'),
    role: z.enum(signupRoles).default('institution'),
    dateOfBirth: z.string().optional().or(z.literal('')),
    gender: z.string().optional().or(z.literal('')),
    termsAccepted: z.boolean().refine((accepted) => accepted, 'You must agree to the Terms and Conditions to create an account'),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'parent' && !data.phone) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['phone'], message: 'Phone is required for parents' })
    }
    if (data.phone && data.phone.length < 7) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['phone'], message: 'Enter a valid phone number' })
    }
    if (data.role === 'student' && !data.dateOfBirth) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['dateOfBirth'], message: 'Date of birth is required for learners' })
    }
    if (data.gender && !['M', 'F', 'Other'].includes(data.gender)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['gender'], message: 'Pick a valid option' })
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

export const studentSchema = z.object({
  admissionNumber: z.string().min(2, 'Admission number is required'),
  fullName: z.string().min(2, 'Full name is required'),
  dateOfBirth: z.string().min(4, 'Date of birth is required'),
  gender: z.enum(['M', 'F', 'Other']),
  currentClassId: z.string().min(2, 'Pick a class'),
  currentAcademicYearId: z.string().min(2, 'Pick an academic year'),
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
