let lockCount = 0

function applyLock(locked: boolean) {
  if (typeof document === 'undefined') return
  const method = locked ? 'add' : 'remove'
  document.documentElement.classList[method]('cbc-modal-open')
  document.body.classList[method]('cbc-modal-open')
}

export function lockBodyScroll(): () => void {
  lockCount += 1
  if (lockCount === 1) applyLock(true)

  let released = false
  return () => {
    if (released) return
    released = true
    lockCount = Math.max(0, lockCount - 1)
    if (lockCount === 0) applyLock(false)
  }
}
