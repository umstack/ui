export interface CoveredFocusInput {
  /** Visible edges of the scroll container, in viewport coordinates. */
  containerTop: number
  containerBottom: number
  /** Space that sticky bars cover at each edge. */
  headerHeight: number
  footerHeight: number
  targetTop: number
  targetBottom: number
  scrollTop: number
  margin?: number
}

/**
 * Scroll position that uncovers a focused element behind a sticky bar.
 * Returns undefined when the element is already clear.
 */
export function computeStickyFocusScroll(input: CoveredFocusInput): number | undefined {
  const margin = Number.isFinite(input.margin) ? Math.max(0, input.margin!) : 8
  const safeTop = input.containerTop + Math.max(0, input.headerHeight) + margin
  const safeBottom = input.containerBottom - Math.max(0, input.footerHeight) - margin

  // The bars leave no room, so the start of the element matters most.
  if (safeBottom <= safeTop) {
    const delta = input.targetTop - safeTop
    return Math.abs(delta) > 0.5 ? Math.max(0, input.scrollTop + delta) : undefined
  }
  if (input.targetTop < safeTop) return Math.max(0, input.scrollTop - (safeTop - input.targetTop))
  if (input.targetBottom > safeBottom) {
    // A tall element must not move its start behind the header.
    const shift = Math.min(input.targetBottom - safeBottom, Math.max(0, input.targetTop - safeTop))
    return shift > 0.5 ? Math.max(0, input.scrollTop + shift) : undefined
  }
  return undefined
}

export function scrollsVertically(element: Element): boolean {
  return /^(auto|scroll|overlay)$/.test(getComputedStyle(element).overflowY)
}

/** Finds the nearest vertically scrollable ancestor, falling back to `window`. */
export function findScrollContainer(element: HTMLElement): HTMLElement | Window {
  let parent = element.parentElement
  while (parent && parent !== document.body && parent !== document.documentElement) {
    if (scrollsVertically(parent)) return parent
    parent = parent.parentElement
  }
  return window
}

/** Scroll position within the real range. Elastic overscroll at either end would look like a change of direction. */
export function readScrollTop(target: HTMLElement | Window): number {
  const node = target instanceof Element ? target : document.documentElement
  const top = target instanceof Element ? node.scrollTop : window.scrollY || node.scrollTop
  const limit = node.scrollHeight - node.clientHeight
  return Math.max(0, limit > 0 ? Math.min(top, limit) : top)
}

/** Pixels in a computed custom property, which keeps the unit its author wrote. */
export function lengthInPixels(value: string, element: Element, fallback: number): number {
  const amount = Number.parseFloat(value)
  if (!Number.isFinite(amount)) return fallback
  const unit = value.trim().replace(/^[-+.\d]+/, '')
  if (unit === 'px' || unit === '') return amount
  if (unit !== 'rem' && unit !== 'em') return fallback
  const size = Number.parseFloat(getComputedStyle(unit === 'rem' ? document.documentElement : element).fontSize)
  return amount * (Number.isFinite(size) ? size : 16)
}

/** Sticky bars stop at the padding of their scroll container, not at its outer edge. */
function visibleArea(scroller: HTMLElement | Window): { top: number; bottom: number } {
  if (!(scroller instanceof Element)) return { top: 0, bottom: window.innerHeight }
  const rect = scroller.getBoundingClientRect()
  const style = getComputedStyle(scroller)
  const inset = (edge: 'Top' | 'Bottom') =>
    (Number.parseFloat(style[`border${edge}Width`]) || 0) + (Number.parseFloat(style[`padding${edge}`]) || 0)
  return { top: rect.top + inset('Top'), bottom: rect.bottom - inset('Bottom') }
}

/**
 * Keep keyboard focus clear of sticky bars in one scroll container.
 * `covered` returns the space the bars take, or undefined when they cannot cover the element.
 */
export function guardCoveredFocus(
  scroller: HTMLElement | Window,
  covered: (target: HTMLElement) => { header: number; footer: number; margin: number } | undefined,
): () => void {
  let frame: number | undefined
  const cancel = () => {
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = undefined
  }
  const check = (target: HTMLElement) => {
    // Moving an element under a pressed pointer would lose the click.
    if (document.activeElement !== target || !target.matches(':focus-visible')) return
    const bars = covered(target)
    const rect = target.getBoundingClientRect()
    if (!bars || rect.height <= 0) return
    const view = visibleArea(scroller)
    const top = computeStickyFocusScroll({
      containerTop: view.top,
      containerBottom: view.bottom,
      headerHeight: bars.header,
      footerHeight: bars.footer,
      targetTop: rect.top,
      targetBottom: rect.bottom,
      scrollTop: scroller instanceof Element ? scroller.scrollTop : window.scrollY,
      margin: bars.margin,
    })
    if (top !== undefined) scroller.scrollTo({ top, behavior: 'instant' })
  }
  const focusIn = (event: Event) => {
    const { target } = event
    cancel()
    if (!(target instanceof HTMLElement)) return
    // The browser scrolls a focused element into view after this event, so look at the result.
    frame = requestAnimationFrame(() => { frame = undefined; check(target) })
  }
  const source: EventTarget = scroller instanceof Element ? scroller : document
  source.addEventListener('focusin', focusIn)
  return () => { cancel(); source.removeEventListener('focusin', focusIn) }
}
