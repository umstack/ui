/**
 * Report every size change of an element or its direct children, and every added or removed child.
 * Late images, web fonts, and new items all change a child without changing the parent's own size.
 */
export function observeChildSizes(root: HTMLElement, listener: () => void): () => void {
  if (typeof ResizeObserver === 'undefined') return () => {}
  const resize = new ResizeObserver(() => listener())
  const observed = new Set<Element>()
  const observeChildren = () => {
    const children = new Set(root.children)
    for (const child of observed) {
      if (!children.has(child)) { resize.unobserve(child); observed.delete(child) }
    }
    for (const child of children) {
      if (!observed.has(child)) { resize.observe(child); observed.add(child) }
    }
  }
  const content = new MutationObserver(() => { observeChildren(); listener() })
  content.observe(root, { childList: true })
  resize.observe(root)
  observeChildren()
  return () => { resize.disconnect(); observed.clear(); content.disconnect() }
}

/** Content-box width before a ResizeObserver reports it, so both sources agree with CSS container queries. */
export function contentWidth(element: HTMLElement): number {
  const style = getComputedStyle(element)
  // rtl: both sides are added up, so their order does not matter.
  const edges = [style.paddingLeft, style.paddingRight, style.borderLeftWidth, style.borderRightWidth]
  const taken = edges.reduce((sum, value) => sum + (Number.parseFloat(value) || 0), 0)
  return Math.max(0, element.getBoundingClientRect().width - taken)
}

/** Width of an element as laid out, or its layout width where a test or an old engine reports no box. */
export function elementWidth(element: HTMLElement): number {
  return element.getBoundingClientRect().width || element.offsetWidth
}

/** Gap between the children of a flex row, in pixels. */
export function columnGap(row: HTMLElement, fallback: number): number {
  const style = getComputedStyle(row)
  const gap = Number.parseFloat(style.columnGap || style.gap)
  return Number.isFinite(gap) ? gap : fallback
}

/**
 * Reads sizes with every given element shown, then hides the hidden ones again.
 * A hidden element has no width, and nothing paints in between.
 */
export function readShown<T>(elements: Iterable<HTMLElement | null | undefined>, read: () => T): T {
  const hidden = [...elements].filter((element): element is HTMLElement => Boolean(element?.hidden))
  for (const element of hidden) element.hidden = false
  const result = read()
  for (const element of hidden) element.hidden = true
  return result
}
