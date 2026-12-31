import { findScrollContainer } from './focus-clearance.js'

export interface TocItem {
  id: string
  label: string
  level?: number
  children?: readonly TocItem[]
}

export interface FlatTocItem {
  id: string
  label: string
  level: number
  depth: number
}

export interface TableOfContentsOptions {
  items: readonly TocItem[]
  /** Accessible name for the `<nav>` landmark. Defaults to "On this page". */
  label?: string
  /** Optional visible heading above the contents list. */
  title?: string
  /** Controlled active section ID. */
  activeId?: string
  /** Initial active section ID when uncontrolled. */
  defaultActiveId?: string
  /** Distance from top of viewport/container (in px) where a heading becomes active. Defaults to 96. */
  offset?: number
  /** Called whenever the active section ID changes. */
  onActiveChange?: (id: string) => void
}

/** Flattens nested TOC items while preserving reading order and visual depth (0..3). */
export function flattenTocItems(items: readonly TocItem[], depth = 0): FlatTocItem[] {
  const result: FlatTocItem[] = []
  const clampedDepth = Math.min(3, Math.max(0, depth))
  for (const item of items) {
    result.push({
      id: item.id,
      label: item.label,
      level: item.level ?? clampedDepth + 2,
      depth: clampedDepth,
    })
    if (item.children && item.children.length > 0) {
      result.push(...flattenTocItems(item.children, depth + 1))
    }
  }
  return result
}

export interface TocSectionPosition {
  id: string
  top: number
}

/**
 * Resolves the active section given each heading's `getBoundingClientRect().top` relative to the viewport.
 * Picks the last heading whose top is at or above `offset`; if none have crossed yet, picks the first.
 */
export function resolveActiveTocId(
  sections: readonly TocSectionPosition[],
  offset = 96,
): string | undefined {
  if (sections.length === 0) return undefined
  let active = sections[0]!.id
  for (const section of sections) {
    if (section.top <= offset) {
      active = section.id
    } else {
      break
    }
  }
  return active
}

export function resolveTocActiveId(
  items: readonly FlatTocItem[],
  controlled: string | undefined,
  internal: string | undefined,
): string | undefined {
  if (controlled !== undefined) return controlled
  if (internal !== undefined && items.some(item => item.id === internal)) return internal
  return items[0]?.id
}

/** Room above a section that the author's own CSS keeps free when the browser scrolls to it. */
function scrollClearance(section: HTMLElement, scroller: Element): number {
  const margin = Number.parseFloat(getComputedStyle(section).scrollMarginTop) || 0
  const padding = Number.parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0
  return margin + padding
}

/**
 * Follows the sections of TableOfContents links while the page or the panel around them scrolls.
 * Links remain real `<a href="#id">` elements that work without JavaScript.
 */
export class TableOfContentsController {
  private readonly getItems: () => readonly FlatTocItem[]
  private readonly getOffset: () => number
  private readonly onActive: (id: string) => void
  private abort: AbortController | undefined
  private observer: IntersectionObserver | undefined
  private lastId: string | undefined
  /**
   * The section the reader asked for. Several short sections at the end of a page share one scroll
   * position, so only the request tells which of them is meant.
   */
  private chosen: string | undefined
  private reachedEnd = false

  constructor(config: {
    getItems: () => readonly FlatTocItem[]
    getOffset: () => number
    onActive: (id: string) => void
  }) {
    this.getItems = config.getItems
    this.getOffset = config.getOffset
    this.onActive = config.onActive
  }

  connect(): void {
    if (this.abort || typeof window === 'undefined') return
    this.abort = new AbortController()
    const { signal } = this.abort

    // Scrolling panels do not bubble their scroll event.
    window.addEventListener('scroll', this.updateFromDom, { capture: true, passive: true, signal })
    window.addEventListener('hashchange', this.onHashChange, { signal })
    this.chosen = this.idFromAddress()
    this.observeHeadings()
  }

  /** Look the sections up again. Call when the items or the offset change. */
  refresh(): void {
    if (!this.abort) return
    this.observeHeadings()
  }

  disconnect(): void {
    this.abort?.abort()
    this.abort = undefined
    this.observer?.disconnect()
    this.observer = undefined
  }

  /** The reader activated the link of a section. */
  choose(id: string): void {
    this.chosen = id
    this.reachedEnd = false
    this.lastId = id
    this.onActive(id)
  }

  private observeHeadings(): void {
    this.observer?.disconnect()
    this.observer = undefined
    if (typeof document === 'undefined' || typeof IntersectionObserver === 'undefined') return

    const targets: HTMLElement[] = []
    for (const item of this.getItems()) {
      const el = document.getElementById(item.id)
      if (el) targets.push(el)
    }
    if (targets.length === 0) return

    this.observer = new IntersectionObserver(
      () => this.updateFromDom(),
      { rootMargin: `-${this.getOffset()}px 0px -60% 0px`, threshold: [0, 1] },
    )
    for (const target of targets) this.observer.observe(target)
  }

  private idFromAddress(): string | undefined {
    const raw = window.location.hash.slice(1)
    let id = raw
    try { id = decodeURIComponent(raw) } catch { /* Not encoded by a browser, so use it as it is. */ }
    return this.getItems().find(item => item.id === id || item.id === raw)?.id
  }

  private readonly onHashChange = (): void => {
    const id = this.idFromAddress()
    if (!id || id === this.lastId) return
    this.choose(id)
  }

  readonly updateFromDom = (): void => {
    if (typeof document === 'undefined') return
    const sections: Array<{ id: string; element: HTMLElement; top: number }> = []
    for (const item of this.getItems()) {
      const element = document.getElementById(item.id)
      if (element && element.checkVisibility?.() !== false) {
        sections.push({ id: item.id, element, top: element.getBoundingClientRect().top })
      }
    }
    if (sections.length === 0) return

    const container = findScrollContainer(sections[0]!.element)
    const scroller = container instanceof Element ? container : document.documentElement
    const viewTop = container instanceof Element ? container.getBoundingClientRect().top : 0
    const viewBottom = viewTop + scroller.clientHeight
    const offset = Math.max(this.getOffset(), ...sections.map(section => scrollClearance(section.element, scroller)))
    // One pixel more: browsers round the position they scroll to.
    const byPosition = resolveActiveTocId(sections.map(({ id, top }) => ({ id, top: top - viewTop })), offset + 1)

    const range = scroller.scrollHeight - scroller.clientHeight
    if (range > 1 && scroller.scrollTop >= range - 1) {
      // The last sections cannot reach the top, so the end of the page marks them.
      this.reachedEnd = true
      const visible = sections.filter(section => section.top < viewBottom)
      const chosen = visible.find(section => section.id === this.chosen && section.top >= viewTop - 1)
      this.emit((chosen ?? visible.at(-1))?.id ?? byPosition)
      return
    }
    // The reader arrived at the chosen section, or scrolled away from it.
    if (this.reachedEnd || byPosition === this.chosen) this.chosen = undefined
    this.reachedEnd = false
    this.emit(byPosition)
  }

  private emit(id: string | undefined): void {
    if (!id || this.lastId === id) return
    this.lastId = id
    this.onActive(id)
  }
}
