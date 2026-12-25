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

/**
 * Tracks headings referenced by TableOfContents links via IntersectionObserver, scroll, and hashchange.
 * Links remain real `<a href="#id">` elements that work without JavaScript.
 */
export class TableOfContentsController {
  private readonly getItems: () => readonly FlatTocItem[]
  private readonly getOffset: () => number
  private readonly onActive: (id: string) => void
  private abort: AbortController | undefined
  private observer: IntersectionObserver | undefined
  private lastId: string | undefined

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

    window.addEventListener('scroll', this.updateFromDom, { passive: true, signal })
    window.addEventListener('hashchange', this.onHashChange, { signal })
    this.observeHeadings()
  }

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

  private readonly onHashChange = (): void => {
    const hash = typeof window !== 'undefined' ? window.location.hash.slice(1) : ''
    if (!hash) return
    if (this.getItems().some(item => item.id === hash)) {
      this.emit(hash)
    }
  }

  readonly updateFromDom = (): void => {
    if (typeof document === 'undefined') return
    const positions: TocSectionPosition[] = []
    for (const item of this.getItems()) {
      const el = document.getElementById(item.id)
      if (el) positions.push({ id: item.id, top: el.getBoundingClientRect().top })
    }
    const next = resolveActiveTocId(positions, this.getOffset())
    if (next) this.emit(next)
  }

  private emit(id: string): void {
    if (this.lastId === id) return
    this.lastId = id
    this.onActive(id)
  }
}
