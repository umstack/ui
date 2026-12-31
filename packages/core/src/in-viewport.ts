export interface InViewportOptions {
  root?: Element | Document | null
  rootMargin?: string
  threshold?: number | number[]
  /** Stop observing after the first time on screen; `inView` then stays `true`. Defaults to `false`. */
  once?: boolean
  /** Fallback value used during SSR or when `IntersectionObserver` is unavailable. Defaults to `false`. */
  fallback?: boolean
}

export interface InViewportSnapshot {
  readonly inView: boolean
  readonly intersectionRatio: number
  readonly supported: boolean
}

/**
 * Observe whether an element is currently visible in the viewport using `IntersectionObserver`.
 * Returns a cleanup function that disconnects the observer.
 */
export function observeInViewport(
  element: Element,
  listener: (snapshot: InViewportSnapshot) => void,
  options: InViewportOptions = {},
): () => void {
  const fallback = Boolean(options.fallback)
  if (typeof window === 'undefined' || typeof IntersectionObserver !== 'function') {
    listener({ inView: fallback, intersectionRatio: fallback ? 1 : 0, supported: false })
    return () => {}
  }

  let stopped = false
  const observer = new IntersectionObserver(
    (entries) => {
      if (stopped) return
      let match: IntersectionObserverEntry | undefined
      for (const entry of entries) {
        if (entry.target === element) match = entry
      }
      if (!match) return
      const inView = Boolean(match.isIntersecting)
      listener({
        inView,
        intersectionRatio: typeof match.intersectionRatio === 'number' ? match.intersectionRatio : (inView ? 1 : 0),
        supported: true,
      })
      if (inView && options.once) {
        stopped = true
        observer.disconnect()
      }
    },
    {
      root: options.root ?? null,
      rootMargin: options.rootMargin,
      threshold: options.threshold,
    },
  )

  observer.observe(element)
  return () => {
    stopped = true
    observer.disconnect()
  }
}

/**
 * Stateful controller wrapping `observeInViewport` with element rebinding and SSR safety.
 */
export class InViewportController {
  private readonly options: InViewportOptions
  private readonly listeners = new Set<() => void>()
  private stopObserve: (() => void) | undefined
  private element: Element | null = null
  private snapshot: InViewportSnapshot
  private disposed = false

  constructor(options: InViewportOptions = {}) {
    this.options = options
    const supported = typeof window !== 'undefined' && typeof IntersectionObserver === 'function'
    const fallback = Boolean(options.fallback)
    this.snapshot = {
      inView: supported ? false : fallback,
      intersectionRatio: !supported && fallback ? 1 : 0,
      supported,
    }
  }

  private emit(next: InViewportSnapshot): void {
    if (
      this.snapshot.inView === next.inView &&
      this.snapshot.intersectionRatio === next.intersectionRatio &&
      this.snapshot.supported === next.supported
    ) {
      return
    }
    this.snapshot = next
    for (const listener of this.listeners) listener()
  }

  getSnapshot(): InViewportSnapshot {
    return this.snapshot
  }

  observe(element: Element | null | undefined): void {
    if (this.disposed) return
    const nextElement = element ?? null
    if (nextElement === this.element) return
    this.stopObserve?.()
    this.stopObserve = undefined
    this.element = nextElement
    if (this.options.once && this.snapshot.inView && this.snapshot.supported) return
    if (!nextElement) {
      const supported = typeof window !== 'undefined' && typeof IntersectionObserver === 'function'
      const fallback = Boolean(this.options.fallback)
      this.emit({ inView: supported ? false : fallback, intersectionRatio: 0, supported })
      return
    }
    this.stopObserve = observeInViewport(nextElement, next => this.emit(next), this.options)
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.stopObserve?.()
    this.stopObserve = undefined
    this.element = null
    this.listeners.clear()
  }
}

export function createInViewport(options?: InViewportOptions): InViewportController {
  return new InViewportController(options)
}
