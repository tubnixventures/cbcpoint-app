import { reactive, ref } from 'vue'
import type { z } from 'zod'

/** Zod-backed form state: validates on submit, tracks per-field errors. */
export function useForm<S extends z.ZodTypeAny>(
  schema: S,
  initial: Record<string, unknown> = {},
) {
  const values = reactive<Record<string, unknown>>({ ...initial })
  const errors = reactive<Record<string, string>>({})
  const submitting = ref(false)

  function validate(): boolean {
    for (const k of Object.keys(errors)) delete errors[k]
    const parsed = schema.safeParse(values)
    if (parsed.success) {
      Object.assign(values, parsed.data)
      return true
    }
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form')
      if (!errors[key]) errors[key] = issue.message
    }
    return false
  }

  async function submit<R>(fn: (data: z.infer<S>) => Promise<R>): Promise<R | null> {
    if (!validate()) return null
    submitting.value = true
    try {
      return await fn(values as z.infer<S>)
    } finally {
      submitting.value = false
    }
  }

  function reset(next: Record<string, unknown> = {}) {
    for (const k of Object.keys(values)) delete values[k]
    Object.assign(values, next)
    for (const k of Object.keys(errors)) delete errors[k]
  }

  return { values, errors, submitting, validate, submit, reset }
}
