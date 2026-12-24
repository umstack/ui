/**
 * Continue keyboard focus after a focused toast left `region`: the toast now at `index`, the one
 * before it, any other closeable toast, or `previousFocus`. A user who already moved on to another
 * control keeps it.
 */
export function restoreToastFocus(
  region: HTMLElement | null | undefined,
  index: number,
  previousFocus: HTMLElement | null | undefined,
): void {
  const doc = region?.ownerDocument ?? previousFocus?.ownerDocument
  const active = doc?.activeElement
  if (active && active !== doc.body && !region?.contains(active)) return

  const toasts = region ? Array.from(region.querySelectorAll<HTMLElement>('.toast')) : []
  const close = [toasts[index], toasts[index - 1], ...toasts]
    .map(toast => toast?.querySelector<HTMLButtonElement>('.toast-close'))
    .find(button => button)
  if (close) close.focus()
  else if (previousFocus?.isConnected) previousFocus.focus()
}
