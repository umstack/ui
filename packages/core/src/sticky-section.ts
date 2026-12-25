import { cssLength } from './layout.js'
import { createMediaQuery, reducedMotionQuery } from './media-query.js'

export interface StickySectionOptions {
  /** Accessible name for the section landmark. */
  label?: string
  /** Optional max height enabling internal scrolling (pixels or CSS length). */
  maxHeight?: number | string
  /** Extra breathing room when scrolling focused controls clear of sticky bars. Defaults to 8px. */
  scrollMargin?: number | string
  /** Top sticky offset for the header (pixels or CSS length). Defaults to 0. */
  headerOffset?: number | string
  /** Bottom sticky offset for the footer (pixels or CSS length). Defaults to 0. */
  footerOffset?: number | string
  /** Draw a border around the section container. */
  bordered?: boolean
}

export interface StickyScrollInput {
  containerTop: number
  containerBottom: number
  headerHeight: number
  footerHeight: number
  targetTop: number
  targetBottom: number
  scrollTop: number
  margin?: number
}

export interface StickyEdgeState {
  headerStuck: boolean
  footerStuck: boolean
}

export function stickySectionStyle(options: StickySectionOptions): Record<
  '--sticky-section-max-height' | '--sticky-scroll-margin' | '--sticky-header-offset' | '--sticky-footer-offset',
  string | undefined
> {
  return {
    '--sticky-section-max-height': cssLength(options.maxHeight),
    '--sticky-scroll-margin': cssLength(options.scrollMargin),
    '--sticky-header-offset': cssLength(options.headerOffset),
    '--sticky-footer-offset': cssLength(options.footerOffset),
  }
}

/**
 * Computes the scrollTop adjustment needed so a focused descendant is never
 * obscured behind a sticky header or footer. Returns undefined when already clear.
 */
export function computeStickyFocusScroll(input: StickyScrollInput): number | undefined {
  const margin = Number.isFinite(input.margin) ? Math.max(0, input.margin!) : 8
  const safeTop = input.containerTop + Math.max(0, input.headerHeight) + margin
  const safeBottom = input.containerBottom - Math.max(0, input.footerHeight) - margin

  // If the visible viewport between sticky header and footer is collapsed, prefer aligning to safeTop.
  if (safeBottom <= safeTop) {
    const delta = input.targetTop - safeTop
    return Math.abs(delta) > 0.5 ? Math.max(0, input.scrollTop + delta) : undefined
  }

  if (input.targetTop < safeTop) {
    return Math.max(0, input.scrollTop - (safeTop - input.targetTop))
  }
  if (input.targetBottom > safeBottom) {
    // Do not push the top of a tall target behind the sticky header.
    const shift = input.targetBottom - safeBottom
    const maxShift = Math.max(0, input.targetTop - safeTop)
    const applied = Math.min(shift, maxShift)
    return applied > 0.5 ? Math.max(0, input.scrollTop + applied) : undefined
  }
  return undefined
}

export function stickyEdgeState(scrollTop: number, scrollHeight: number, clientHeight: number): StickyEdgeState {
  const maxScroll = Math.max(0, scrollHeight - clientHeight)
  if (maxScroll <= 1) return { headerStuck: false, footerStuck: false }
  return {
    headerStuck: scrollTop > 1,
    footerStuck: scrollTop < maxScroll - 1,
  }
}

export class StickySectionController {
  private root: HTMLElement | undefined
  private resizeObserver: ResizeObserver | undefined
  private readonly handleScroll: () => void
  private readonly handleFocusIn: (event: FocusEvent) => void

  constructor() {
    this.handleScroll = () => this.updateEdges()
    this.handleFocusIn = (event: FocusEvent) => this.ensureFocusedVisible(event.target)
  }

  connect(root: HTMLElement) {
    this.disconnect()
    this.root = root
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.syncBarHeights())
      this.resizeObserver.observe(root)
      const header = root.querySelector<HTMLElement>('.sticky-section-header')
      const footer = root.querySelector<HTMLElement>('.sticky-section-footer')
      if (header) this.resizeObserver.observe(header)
      if (footer) this.resizeObserver.observe(footer)
    }
    root.addEventListener('scroll', this.handleScroll, { passive: true })
    root.addEventListener('focusin', this.handleFocusIn)
    this.syncBarHeights()
    this.updateEdges()
  }

  disconnect() {
    if (this.root) {
      this.root.removeEventListener('scroll', this.handleScroll)
      this.root.removeEventListener('focusin', this.handleFocusIn)
    }
    this.resizeObserver?.disconnect()
    this.resizeObserver = undefined
    this.root = undefined
  }

  syncBarHeights() {
    const root = this.root
    if (!root) return
    const header = root.querySelector<HTMLElement>('.sticky-section-header')
    const footer = root.querySelector<HTMLElement>('.sticky-section-footer')
    const headerHeight = header ? Math.ceil(header.getBoundingClientRect().height || header.offsetHeight) : 0
    const footerHeight = footer ? Math.ceil(footer.getBoundingClientRect().height || footer.offsetHeight) : 0
    if (headerHeight > 0) root.style.setProperty('--sticky-header-height', `${headerHeight}px`)
    else if (!header) root.style.setProperty('--sticky-header-height', '0px')
    if (footerHeight > 0) root.style.setProperty('--sticky-footer-height', `${footerHeight}px`)
    else if (!footer) root.style.setProperty('--sticky-footer-height', '0px')
    this.updateEdges()
  }

  updateEdges() {
    const root = this.root
    if (!root) return
    const { headerStuck, footerStuck } = stickyEdgeState(root.scrollTop, root.scrollHeight, root.clientHeight)
    if (headerStuck) root.dataset.headerStuck = ''
    else delete root.dataset.headerStuck
    if (footerStuck) root.dataset.footerStuck = ''
    else delete root.dataset.footerStuck
  }

  ensureFocusedVisible(target: EventTarget | null) {
    const root = this.root
    if (!root || !(target instanceof HTMLElement)) return
    const body = root.querySelector<HTMLElement>('.sticky-section-body')
    if (!body || !body.contains(target)) return
    const header = root.querySelector<HTMLElement>('.sticky-section-header')
    const footer = root.querySelector<HTMLElement>('.sticky-section-footer')

    const containerRect = root.getBoundingClientRect()
    const targetRect = target.getBoundingClientRect()
    if (containerRect.height <= 0 || targetRect.height <= 0) return

    const headerHeight = header ? (header.getBoundingClientRect().height || header.offsetHeight) : 0
    const footerHeight = footer ? (footer.getBoundingClientRect().height || footer.offsetHeight) : 0
    const marginRaw = Number.parseFloat(getComputedStyle(root).getPropertyValue('--sticky-scroll-margin'))
    const margin = Number.isFinite(marginRaw) ? marginRaw : 8

    const nextScrollTop = computeStickyFocusScroll({
      containerTop: containerRect.top,
      containerBottom: containerRect.bottom,
      headerHeight,
      footerHeight,
      targetTop: targetRect.top,
      targetBottom: targetRect.bottom,
      scrollTop: root.scrollTop,
      margin,
    })
    if (nextScrollTop === undefined) return
    const reduced = createMediaQuery(reducedMotionQuery).getSnapshot()
    if (typeof root.scrollTo === 'function') {
      root.scrollTo({ top: nextScrollTop, behavior: reduced ? 'auto' : 'smooth' })
    } else {
      root.scrollTop = nextScrollTop
    }
  }
}
