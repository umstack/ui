const TABBABLE_SELECTOR =
  'button, input, select, textarea, a[href], area[href], summary, iframe, audio[controls], video[controls], [tabindex], [contenteditable]'

/** Whether the element cannot take focus because it is hidden, inert, or inside a closed `<details>`. */
export function isHiddenFromFocus(node: HTMLElement, hasLayout: boolean): boolean {
  if (node.closest('[hidden], [inert]')) return true
  for (let details = node.closest('details:not([open])'); details; details = details.parentElement?.closest('details:not([open])') ?? null) {
    if (!details.querySelector(':scope > summary')?.contains(node)) return true
  }
  if (getComputedStyle(node).visibility === 'hidden') return true
  if (hasLayout) return node.getClientRects().length === 0
  for (let element: HTMLElement | null = node; element; element = element.parentElement) {
    if (getComputedStyle(element).display === 'none') return true
  }
  return false
}

/** All elements inside `container` that Tab stops at, in Tab order. `accepts` narrows the candidates. */
export function tabbableElements(container: HTMLElement, accepts?: (node: HTMLElement) => boolean): HTMLElement[] {
  const hasLayout = container.getClientRects().length > 0
  const candidates = [...container.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR)].filter(node =>
    (node.tabIndex >= 0 || node.isContentEditable && !node.hasAttribute('tabindex'))
    && !node.matches(':disabled, input[type="hidden"]')
    && (!accepts || accepts(node))
    && !isHiddenFromFocus(node, hasLayout))

  // A native radio group contributes its checked radio (or first enabled radio) to tab order.
  const groups = new Map<HTMLFormElement | null, Map<string, HTMLInputElement>>()
  for (const node of candidates) {
    if (!(node instanceof HTMLInputElement) || node.type !== 'radio' || !node.name) continue
    let formGroups = groups.get(node.form)
    if (!formGroups) groups.set(node.form, formGroups = new Map())
    if (!formGroups.has(node.name) || node.checked) formGroups.set(node.name, node)
  }
  return candidates.filter(node => !(node instanceof HTMLInputElement)
    || node.type !== 'radio' || !node.name || groups.get(node.form)?.get(node.name) === node)
    .sort((a, b) => (a.tabIndex > 0 ? a.tabIndex : Infinity) - (b.tabIndex > 0 ? b.tabIndex : Infinity))
}
