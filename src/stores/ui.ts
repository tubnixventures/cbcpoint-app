import { ref } from 'vue'
import { defineStore } from 'pinia'
import { nanoid } from 'nanoid'

export interface Toast {
  id: string
  kind: 'success' | 'error' | 'info'
  message: string
}

export type ActivityStage = 'loading' | 'awaiting' | 'verifying' | 'success' | 'failed'

export interface ActivitySecondaryAction {
  label: string
  onClick: () => void | Promise<void>
}

export interface ActivityState {
  open: boolean
  stage: ActivityStage
  /** Exact name of the operation event, e.g. "Linking student", "Initiating payment". */
  eventName: string
  title: string
  message: string
  detail?: string
  primaryLabel?: string
  onPrimary?: () => void | Promise<void>
  retryLabel?: string
  onRetry?: () => void | Promise<void>
  secondaryAction?: ActivitySecondaryAction
  showDashboardOnFail?: boolean
  showDashboardOnSuccess?: boolean
}

export interface RunActivityOptions {
  eventName: string
  loadingTitle?: string
  loadingMessage?: string
  successTitle?: string
  successMessage?: string
  failedTitle?: string
  primaryLabel?: string
  onPrimary?: () => void | Promise<void>
  secondaryAction?: ActivitySecondaryAction
  showDashboardOnFail?: boolean
  showDashboardOnSuccess?: boolean
  /** Auto-close the success modal after ms if set, otherwise user clicks Done. */
  autoCloseSuccessMs?: number
}

const emptyActivity = (): ActivityState => ({
  open: false,
  stage: 'loading',
  eventName: '',
  title: '',
  message: '',
  showDashboardOnFail: true,
  showDashboardOnSuccess: false,
})

export const useUiStore = defineStore('ui', () => {
  const sidebarOpen = ref(false)
  const toasts = ref<Toast[]>([])
  const activity = ref<ActivityState>(emptyActivity())

  function toggleSidebar(force?: boolean) {
    sidebarOpen.value = force ?? !sidebarOpen.value
  }

  function notify(kind: Toast['kind'], message: string, ttlMs = 4500) {
    const id = nanoid(10)
    toasts.value.push({ id, kind, message })
    window.setTimeout(() => dismiss(id), ttlMs)
  }

  function dismiss(id: string) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  function startActivity(opts: Partial<ActivityState> & { eventName: string; title: string; message: string }) {
    activity.value = {
      ...emptyActivity(),
      open: true,
      stage: opts.stage ?? 'loading',
      ...opts,
    }
  }

  function updateActivity(patch: Partial<ActivityState>) {
    activity.value = {
      ...activity.value,
      ...patch,
      open: true,
    }
  }

  function succeedActivity(opts: {
    eventName?: string
    title: string
    message: string
    detail?: string
    primaryLabel?: string
    onPrimary?: () => void | Promise<void>
    showDashboardOnSuccess?: boolean
  }) {
    activity.value = {
      ...activity.value,
      open: true,
      stage: 'success',
      eventName: opts.eventName ?? activity.value.eventName,
      title: opts.title,
      message: opts.message,
      detail: opts.detail,
      primaryLabel: opts.primaryLabel ?? 'Done',
      onPrimary: opts.onPrimary,
      onRetry: undefined,
      showDashboardOnSuccess: opts.showDashboardOnSuccess ?? false,
    }
  }

  function failActivity(opts: {
    eventName?: string
    title: string
    message: string
    detail?: string
    retryLabel?: string
    onRetry?: () => void | Promise<void>
    secondaryAction?: ActivitySecondaryAction
    showDashboardOnFail?: boolean
  }) {
    activity.value = {
      ...activity.value,
      open: true,
      stage: 'failed',
      eventName: opts.eventName ?? activity.value.eventName,
      title: opts.title,
      message: opts.message,
      detail: opts.detail,
      retryLabel: opts.retryLabel ?? 'Try again',
      onRetry: opts.onRetry,
      secondaryAction: opts.secondaryAction,
      showDashboardOnFail: opts.showDashboardOnFail ?? true,
    }
  }

  function closeActivity() {
    activity.value = emptyActivity()
  }

  /**
   * Executes an async operation while driving the animated ActivityModal
   * through loading -> success | failed (with built-in Try again & Go to dashboard).
   */
  async function runActivity<T>(opts: RunActivityOptions, task: () => Promise<T>): Promise<T | null> {
    const exec = async (): Promise<T | null> => {
      startActivity({
        stage: 'loading',
        eventName: opts.eventName,
        title: opts.loadingTitle ?? `${opts.eventName}…`,
        message: opts.loadingMessage ?? 'Please wait while we process your request.',
      })
      try {
        const result = await task()
        succeedActivity({
          eventName: opts.eventName,
          title: opts.successTitle ?? `${opts.eventName} completed`,
          message: opts.successMessage ?? 'Everything was saved and updated.',
          primaryLabel: opts.primaryLabel ?? 'Done',
          onPrimary: opts.onPrimary,
          showDashboardOnSuccess: opts.showDashboardOnSuccess,
        })
        if (opts.autoCloseSuccessMs) {
          window.setTimeout(() => {
            if (activity.value.stage === 'success' && activity.value.eventName === opts.eventName) {
              closeActivity()
            }
          }, opts.autoCloseSuccessMs)
        }
        return result
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'An unexpected error occurred.'
        failActivity({
          eventName: opts.eventName,
          title: opts.failedTitle ?? `${opts.eventName} failed`,
          message: msg,
          onRetry: () => {
            void exec()
          },
          secondaryAction: opts.secondaryAction,
          showDashboardOnFail: opts.showDashboardOnFail ?? true,
        })
        return null
      }
    }
    return exec()
  }

  return {
    sidebarOpen,
    toasts,
    activity,
    toggleSidebar,
    notify,
    dismiss,
    startActivity,
    updateActivity,
    succeedActivity,
    failActivity,
    closeActivity,
    runActivity,
  }
})
