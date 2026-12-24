/**
 * Listens for Escape and outside pointerdown while a controlled overlay is open,
 * since a `popover="manual"` element gets no native light dismiss.
 */
export function controlledDismiss(
  inside: () => ReadonlyArray<Element | null | undefined>,
  requestClose: () => void,
): (active: boolean) => void {
  let abort: AbortController | undefined
  return (active: boolean) => {
    if (active === (abort !== undefined)) return
    if (!active) {
      abort?.abort()
      abort = undefined
      return
    }
    const doc = inside().find((node): node is Element => node != null)?.ownerDocument
      ?? (typeof document !== 'undefined' ? document : undefined)
    if (!doc) return
    abort = new AbortController()
    const { signal } = abort
    doc.addEventListener('pointerdown', (event) => {
      const target = event.target
      if (target instanceof Node && inside().some((node) => node?.contains(target))) return
      requestClose()
    }, { capture: true, signal })
    doc.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !event.defaultPrevented) requestClose()
    }, { signal })
  }
}
