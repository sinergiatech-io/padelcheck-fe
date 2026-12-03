import { useEffect, type RefObject } from 'react'

/**
 * `showModal()` focuses the first focusable control. On Safari iOS that control matches `:focus-visible`
 * even after a tap, so a `Button` shows its keyboard ring (lime `ring-primary-500/40`) as soon as the sheet opens.
 * Moving the initial focus to the dialog title (or the dialog itself) hides that ring for pointer users,
 * while Tab still reaches the first option and shows the ring. The title stays announced via `aria-labelledby`.
 */
export function focusDialogInitialTarget(dialog: HTMLDialogElement) {
  const labelledBy = dialog.getAttribute('aria-labelledby')?.split(/\s+/)[0]
  const heading = labelledBy ? dialog.ownerDocument.getElementById(labelledBy) : null
  const target = heading && dialog.contains(heading) ? heading : dialog
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
  target.style.outline = 'none'
  target.focus({ preventScroll: true })
}

/** Opens the native modal and then moves the initial focus; the order matters because `showModal()` resets focus. */
export function openModalDialog(dialog: HTMLDialogElement | null | undefined) {
  if (!dialog || dialog.open) return
  dialog.showModal()
  focusDialogInitialTarget(dialog)
}

/** Opens the dialog when `open` is true (default: on mount) with the shared initial focus. */
export function useModalDialog(dialog: RefObject<HTMLDialogElement>, open = true) {
  useEffect(() => {
    if (open) openModalDialog(dialog.current)
  }, [dialog, open])
}
