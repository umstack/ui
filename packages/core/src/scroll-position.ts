import { Throttler } from './throttle.js'

export type VerticalScrollDirection = 'up' | 'down' | 'none'
export type HorizontalScrollDirection = 'left' | 'right' | 'none'

export interface ScrollPositionSnapshot {
  readonly x: number
  readonly y: number
  readonly directionX: HorizontalScrollDirection
  readonly directionY: VerticalScrollDirection
  readonly atTop: boolean
  readonly atBottom: boolean
}

export interface ScrollPositionOptions {
  /** Minimum delta (px) before updating direction. Defaults to `0`. */
  threshold?: number
  /** Optional throttle interval (ms) for scroll notifications. Defaults to `0` (every scroll event). */
  throttleMs?: number
}

/** Safari reports positions past both ends while the page bounces; the way back is not a new direction. */
function withinPage(x: number, y: number, maxY: number): { x: number; y: number; maxY: number } {
  const top = Math.max(0, y)
  return { x, y: maxY > 0 ? Math.min(top, maxY) : top, maxY }
}

function readMetrics(target: Window | Element): { x: number; y: number; maxY: number } {
  // `instanceof Window` is false for a window from another frame.
  if ('window' in target) {
    const doc = target.document?.documentElement
    // rtl: DOM scrollX/scrollLeft are the browser APIs for raw horizontal scroll coordinates
    const x = typeof target.scrollX === 'number' ? target.scrollX : (doc?.scrollLeft ?? 0)
    const y = typeof target.scrollY === 'number' ? target.scrollY : (doc?.scrollTop ?? 0)
    const scrollHeight = doc?.scrollHeight ?? 0
    const clientHeight = target.innerHeight || doc?.clientHeight || 0
    return withinPage(x, y, Math.max(0, scrollHeight - clientHeight))
  }
  const el = target as Element
  // rtl: DOM scrollLeft is the browser API for raw horizontal scroll offset
  return withinPage(el.scrollLeft, el.scrollTop, Math.max(0, el.scrollHeight - el.clientHeight))
}

const EMPTY_SCROLL: ScrollPositionSnapshot = {
  x: 0,
  y: 0,
  directionX: 'none',
  directionY: 'none',
  atTop: true,
  atBottom: false,
}

/**
 * Observe scroll position and scroll direction on `window` or a scrollable element
 * with a passive listener and optional throttling.
 */
export function observeScrollPosition(
  target: Window | Element | null | undefined,
  listener: (snapshot: ScrollPositionSnapshot) => void,
  options: ScrollPositionOptions = {},
): () => void {
  const resolved = target === undefined ? (typeof window !== 'undefined' ? window : null) : target
  if (!resolved) {
    listener(EMPTY_SCROLL)
    return () => {}
  }

  const threshold = Number.isFinite(options.threshold) && (options.threshold ?? 0) > 0 ? options.threshold! : 0
  const throttleMs = Number.isFinite(options.throttleMs) && (options.throttleMs ?? 0) > 0 ? options.throttleMs! : 0

  const initial = readMetrics(resolved)
  let lastX = initial.x
  let lastY = initial.y
  let directionX: HorizontalScrollDirection = 'none'
  let directionY: VerticalScrollDirection = 'none'

  const compute = (): ScrollPositionSnapshot => {
    const metrics = readMetrics(resolved)
    const dx = metrics.x - lastX
    const dy = metrics.y - lastY

    if (Math.abs(dx) > threshold) {
      directionX = dx > 0 ? 'right' : 'left'
      lastX = metrics.x
    }
    if (Math.abs(dy) > threshold) {
      directionY = dy > 0 ? 'down' : 'up'
      lastY = metrics.y
    }

    return {
      x: metrics.x,
      y: metrics.y,
      directionX,
      directionY,
      atTop: metrics.y <= 0,
      atBottom: metrics.maxY > 0 && metrics.y >= metrics.maxY - 1,
    }
  }

  listener({
    x: initial.x,
    y: initial.y,
    directionX: 'none',
    directionY: 'none',
    atTop: initial.y <= 0,
    atBottom: initial.maxY > 0 && initial.y >= initial.maxY - 1,
  })

  const throttler = throttleMs > 0 ? new Throttler(() => listener(compute()), { intervalMs: throttleMs }) : null
  const onScroll = () => {
    if (throttler) throttler.call()
    else listener(compute())
  }

  resolved.addEventListener('scroll', onScroll, { passive: true })
  return () => {
    resolved.removeEventListener('scroll', onScroll)
    throttler?.cancel()
  }
}

/**
 * Stateful scroll position and direction controller with target rebinding and SSR safety.
 */
export class ScrollPositionController {
  private readonly options: ScrollPositionOptions
  private readonly listeners = new Set<() => void>()
  private stopObserve: (() => void) | undefined
  private target: Window | Element | null | undefined = undefined
  private snapshot: ScrollPositionSnapshot = EMPTY_SCROLL
  private disposed = false

  constructor(options: ScrollPositionOptions = {}) {
    this.options = options
  }

  private emit(next: ScrollPositionSnapshot): void {
    if (
      this.snapshot.x === next.x &&
      this.snapshot.y === next.y &&
      this.snapshot.directionX === next.directionX &&
      this.snapshot.directionY === next.directionY &&
      this.snapshot.atTop === next.atTop &&
      this.snapshot.atBottom === next.atBottom
    ) {
      return
    }
    this.snapshot = next
    for (const listener of this.listeners) listener()
  }

  getSnapshot(): ScrollPositionSnapshot {
    return this.snapshot
  }

  observe(target?: Window | Element | null): void {
    if (this.disposed) return
    const next = target === undefined ? (typeof window !== 'undefined' ? window : null) : target
    if (next === this.target && this.stopObserve) return
    this.stopObserve?.()
    this.stopObserve = undefined
    this.target = next
    if (!next) {
      this.emit(EMPTY_SCROLL)
      return
    }
    this.stopObserve = observeScrollPosition(next, snapshot => this.emit(snapshot), this.options)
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
    this.target = null
    this.listeners.clear()
  }
}

export function createScrollPosition(options?: ScrollPositionOptions): ScrollPositionController {
  return new ScrollPositionController(options)
}
