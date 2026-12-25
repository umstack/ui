import { cssLength } from './layout.js'
import { findScrollContainer, guardCoveredFocus, lengthInPixels, scrollsVertically } from './focus-clearance.js'

export interface StickySectionOptions {
  /** Accessible name for the section landmark. */
  label?: string
  /**
   * Max height that makes the section scroll inside itself (pixels or CSS length).
   * Without it the bars stick to the page or the nearest scrolling ancestor.
   */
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

export function stickyEdgeState(scrollTop: number, scrollHeight: number, clientHeight: number): StickyEdgeState {
  const maxScroll = Math.max(0, scrollHeight - clientHeight)
  if (maxScroll <= 1) return { headerStuck: false, footerStuck: false }
  return {
    headerStuck: scrollTop > 1,
    footerStuck: scrollTop < maxScroll - 1,
  }
}

/** Whether the section scrolls inside itself. Adapters render it as `data-scrollable`. */
export function stickySectionScrolls({ maxHeight }: Pick<StickySectionOptions, 'maxHeight'>): boolean {
  return cssLength(maxHeight) !== undefined
}

export class StickySectionController {
  private root: HTMLElement | undefined
  private scroller: HTMLElement | Window | undefined
  private bars: { header?: HTMLElement; footer?: HTMLElement } = {}
  private resizeObserver: ResizeObserver | undefined
  private cleanup: (() => void)[] = []
  private unguard: (() => void) | undefined
  private readonly handleScroll = () => this.updateEdges()

  connect(root: HTMLElement) {
    this.disconnect()
    this.root = root
    if (typeof ResizeObserver !== 'undefined') {
      const resize = this.resizeObserver = new ResizeObserver(() => this.syncBarHeights())
      resize.observe(root)
      this.cleanup.push(() => resize.disconnect())
    }
    // A bar can appear later, and `data-scrollable` can change with the maximum height.
    const mutation = new MutationObserver(() => this.sync())
    mutation.observe(root, { childList: true, attributes: true, attributeFilter: ['data-scrollable'] })
    this.cleanup.push(() => mutation.disconnect())
    this.sync()
  }

  disconnect() {
    this.cleanup.splice(0).forEach(run => run())
    this.unbindScroller()
    this.resizeObserver = undefined
    this.bars = {}
    this.root = undefined
  }

  /** Apply the current bars and scroll container. */
  sync() {
    const { root } = this
    if (!root) return
    // Only direct children: the body can hold another section.
    const next = {
      header: root.querySelector<HTMLElement>(':scope > .sticky-section-header') ?? undefined,
      footer: root.querySelector<HTMLElement>(':scope > .sticky-section-footer') ?? undefined,
    }
    for (const name of ['header', 'footer'] as const) {
      const before = this.bars[name]
      const after = next[name]
      if (before === after) continue
      if (before) this.resizeObserver?.unobserve(before)
      if (after) this.resizeObserver?.observe(after)
    }
    this.bars = next
    const scroller = this.scrollsItself(root) ? root : findScrollContainer(root)
    if (scroller !== this.scroller) {
      this.unbindScroller()
      this.scroller = scroller
      scroller.addEventListener('scroll', this.handleScroll, { passive: true })
      this.unguard = guardCoveredFocus(scroller, target => this.coveredBy(target))
    }
    this.syncBarHeights()
  }

  syncBarHeights() {
    const { root, bars } = this
    if (!root) return
    for (const name of ['header', 'footer'] as const) {
      root.style.setProperty(`--sticky-${name}-height`, `${Math.ceil(this.heightOf(bars[name]))}px`)
    }
    this.updateEdges()
  }

  updateEdges() {
    const { root, scroller, bars } = this
    if (!root) return
    let edges: StickyEdgeState
    if (scroller === root) edges = stickyEdgeState(root.scrollTop, root.scrollHeight, root.clientHeight)
    else {
      // A bar that left its own edge of the section is stuck to the page.
      const box = root.getBoundingClientRect()
      edges = {
        headerStuck: Boolean(bars.header && bars.header.getBoundingClientRect().top > box.top + 2),
        footerStuck: Boolean(bars.footer && bars.footer.getBoundingClientRect().bottom < box.bottom - 2),
      }
    }
    root.toggleAttribute('data-header-stuck', edges.headerStuck)
    root.toggleAttribute('data-footer-stuck', edges.footerStuck)
  }

  private unbindScroller() {
    this.scroller?.removeEventListener('scroll', this.handleScroll)
    this.unguard?.()
    this.unguard = undefined
    this.scroller = undefined
  }

  private scrollsItself(root: HTMLElement): boolean {
    return root.hasAttribute('data-scrollable') || scrollsVertically(root)
  }

  private heightOf(bar: HTMLElement | undefined): number {
    return bar ? bar.getBoundingClientRect().height || bar.offsetHeight : 0
  }

  private coveredBy(target: HTMLElement) {
    const { root, bars } = this
    const body = root?.querySelector(':scope > .sticky-section-body')
    if (!root || !body?.contains(target)) return
    const cover = (bar: HTMLElement | undefined, edge: 'top' | 'bottom') => bar
      ? this.heightOf(bar) + (Number.parseFloat(getComputedStyle(bar)[edge]) || 0)
      : 0
    return {
      header: cover(bars.header, 'top'),
      footer: cover(bars.footer, 'bottom'),
      margin: lengthInPixels(getComputedStyle(root).getPropertyValue('--sticky-scroll-margin'), root, 8),
    }
  }
}
