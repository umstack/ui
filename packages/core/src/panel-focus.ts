/**
 * Runs `focus` once a panel loses its `hidden` attribute. A framework may render later than the next
 * microtask, and a browser ignores focus inside a hidden element. Returns a function that gives up.
 */
export function focusWhenShown(panel: HTMLElement, focus: () => void): () => void {
  if (!panel.hidden) {
    focus()
    return () => {}
  }
  const observer = new MutationObserver(() => {
    if (panel.hidden) return
    observer.disconnect()
    focus()
  })
  observer.observe(panel, { attributes: true, attributeFilter: ['hidden'] })
  return () => observer.disconnect()
}

/** Whether a `focusout` event moves focus to another element outside `root`, not just away from the window. */
export function focusLeaves(root: HTMLElement, event: FocusEvent): boolean {
  return event.relatedTarget instanceof Node && !root.contains(event.relatedTarget)
}
