import { clamp } from './chart.js'

/** Normalized viewport within a chart plot (`x`, `y` in `[0, 1]`, `scale >= 1`). */
export interface ChartZoomViewport {
  x: number
  y: number
  scaleX: number
  scaleY: number
}

export type ChartZoomAxis = 'both' | 'x' | 'y'

export interface ChartZoomOptions {
  /** Which axes respond to zoom and pan. Defaults to `'both'`. */
  axis?: ChartZoomAxis
  /** Minimum zoom scale (1 = full view). Defaults to 1. */
  minScale?: number
  /** Maximum zoom scale. Defaults to 16. */
  maxScale?: number
  /** Multiplicative zoom step for buttons and keyboard shortcuts. Defaults to 1.5. */
  step?: number
  /** Fraction of the visible span moved per keyboard pan step. Defaults to 0.15. */
  panStep?: number
  /** Wheel zoom sensitivity per pixel of deltaY. Defaults to 0.002. */
  wheelFactor?: number
}

/** Unzoomed full-plot viewport. */
export const initialZoomViewport: ChartZoomViewport = Object.freeze({ x: 0, y: 0, scaleX: 1, scaleY: 1 })

const roundZoom = (value: number) => Math.round(value * 1_000_000) / 1_000_000 + 0

const safeNumber = (value: number, fallback: number) => (Number.isFinite(value) ? value : fallback)

/** Keep zoom scales within bounds and pan origin inside `[0, 1 - 1 / scale]`. */
export function clampZoomViewport(
  viewport: ChartZoomViewport,
  minScale = 1,
  maxScale = 16,
): ChartZoomViewport {
  const low = Math.max(1, safeNumber(minScale, 1))
  const high = Math.max(low, safeNumber(maxScale, 16))
  const scaleX = roundZoom(clamp(safeNumber(viewport.scaleX, 1), low, high))
  const scaleY = roundZoom(clamp(safeNumber(viewport.scaleY, 1), low, high))
  const maxX = Math.max(0, 1 - 1 / scaleX)
  const maxY = Math.max(0, 1 - 1 / scaleY)
  const x = roundZoom(clamp(safeNumber(viewport.x, 0), 0, maxX))
  const y = roundZoom(clamp(safeNumber(viewport.y, 0), 0, maxY))
  return { x, y, scaleX, scaleY }
}

/** Whether the viewport is zoomed in past the default full view. */
export function isZoomed(viewport: ChartZoomViewport): boolean {
  return viewport.scaleX > 1.001 || viewport.scaleY > 1.001
}

/** Zoom by `factor` while keeping the normalized plot point `(anchorX, anchorY)` stationary. */
export function zoomAround(
  viewport: ChartZoomViewport,
  factor: number,
  anchorX = 0.5,
  anchorY = 0.5,
  options: Pick<ChartZoomOptions, 'axis' | 'minScale' | 'maxScale'> = {},
): ChartZoomViewport {
  if (!Number.isFinite(factor) || factor <= 0) return viewport
  const axis = options.axis ?? 'both'
  const minScale = Math.max(1, safeNumber(options.minScale ?? 1, 1))
  const maxScale = Math.max(minScale, safeNumber(options.maxScale ?? 16, 16))
  const ax = clamp(safeNumber(anchorX, 0.5), 0, 1)
  const ay = clamp(safeNumber(anchorY, 0.5), 0, 1)

  const current = clampZoomViewport(viewport, minScale, maxScale)
  const nextScaleX = axis === 'y' ? current.scaleX : clamp(current.scaleX * factor, minScale, maxScale)
  const nextScaleY = axis === 'x' ? current.scaleY : clamp(current.scaleY * factor, minScale, maxScale)

  const worldX = current.x + ax / current.scaleX
  const worldY = current.y + ay / current.scaleY
  const nextX = axis === 'y' ? current.x : worldX - ax / nextScaleX
  const nextY = axis === 'x' ? current.y : worldY - ay / nextScaleY

  return clampZoomViewport({ x: nextX, y: nextY, scaleX: nextScaleX, scaleY: nextScaleY }, minScale, maxScale)
}

/**
 * Pan the viewport by fractions of the currently visible width/height.
 * Positive `deltaX` moves the window right; positive `deltaY` moves it down.
 */
export function panZoomViewport(
  viewport: ChartZoomViewport,
  deltaX: number,
  deltaY: number,
  options: Pick<ChartZoomOptions, 'axis' | 'minScale' | 'maxScale'> = {},
): ChartZoomViewport {
  const axis = options.axis ?? 'both'
  const minScale = Math.max(1, safeNumber(options.minScale ?? 1, 1))
  const maxScale = Math.max(minScale, safeNumber(options.maxScale ?? 16, 16))
  const current = clampZoomViewport(viewport, minScale, maxScale)
  const dx = axis === 'y' ? 0 : safeNumber(deltaX, 0) / current.scaleX
  const dy = axis === 'x' ? 0 : safeNumber(deltaY, 0) / current.scaleY
  return clampZoomViewport(
    { x: current.x + dx, y: current.y + dy, scaleX: current.scaleX, scaleY: current.scaleY },
    minScale,
    maxScale,
  )
}

/** Zoom in or out by one configured step around the center of the visible plot. */
export function zoomByStep(
  viewport: ChartZoomViewport,
  direction: 'in' | 'out',
  options: Pick<ChartZoomOptions, 'axis' | 'minScale' | 'maxScale' | 'step'> = {},
): ChartZoomViewport {
  const step = Math.max(1.05, safeNumber(options.step ?? 1.5, 1.5))
  return zoomAround(viewport, direction === 'in' ? step : 1 / step, 0.5, 0.5, options)
}

/** Return the unzoomed full-plot viewport. */
export function resetZoomViewport(): ChartZoomViewport {
  return { ...initialZoomViewport }
}

/** Map a numeric horizontal domain `[min, max]` to the visible sub-range for a viewport. */
export function zoomVisibleDomain(min: number, max: number, origin: number, scale: number): [number, number] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return [min, max]
  const safeScale = Math.max(1, safeNumber(scale, 1))
  const safeOrigin = clamp(safeNumber(origin, 0), 0, Math.max(0, 1 - 1 / safeScale))
  const span = max - min
  return [min + safeOrigin * span, min + (safeOrigin + 1 / safeScale) * span]
}

/**
 * Map a numeric vertical domain `[min, max]` where SVG y=0 is `max` and y=height is `min`
 * to the visible `[visibleMin, visibleMax]` sub-range.
 */
export function zoomVisibleYDomain(min: number, max: number, originY: number, scaleY: number): [number, number] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return [min, max]
  const safeScale = Math.max(1, safeNumber(scaleY, 1))
  const safeOrigin = clamp(safeNumber(originY, 0), 0, Math.max(0, 1 - 1 / safeScale))
  const span = max - min
  const visibleMax = max - safeOrigin * span
  const visibleMin = max - (safeOrigin + 1 / safeScale) * span
  return [visibleMin, visibleMax]
}

/** Compute an SVG `viewBox` rectangle corresponding to a zoom viewport. */
export function viewBoxForZoom(width: number, height: number, viewport: ChartZoomViewport) {
  const clamped = clampZoomViewport(viewport)
  const vx = Math.round(clamped.x * width * 100) / 100
  const vy = Math.round(clamped.y * height * 100) / 100
  const vw = Math.round((width / clamped.scaleX) * 100) / 100
  const vh = Math.round((height / clamped.scaleY) * 100) / 100
  return { x: vx, y: vy, width: vw, height: vh, viewBox: `${vx} ${vy} ${vw} ${vh}` }
}

/** Whole-number zoom percentage for readouts and live announcements (e.g. `100`, `225`). */
export function zoomPercent(viewport: ChartZoomViewport): number {
  return Math.round(Math.max(viewport.scaleX, viewport.scaleY) * 100)
}

function viewportsEqual(a: ChartZoomViewport, b: ChartZoomViewport): boolean {
  return a.x === b.x && a.y === b.y && a.scaleX === b.scaleX && a.scaleY === b.scaleY
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest('button, a, summary, .chart-tooltip, .chart-toolbar'))
}

/**
 * Mouse wheel, pointer drag, two-finger touch pinch, and keyboard zoom/pan controller.
 * Works on any chart plot element and cleans up completely on `dispose()`.
 */
export class ChartZoomController {
  private readonly events = new AbortController()
  private viewport: ChartZoomViewport = { ...initialZoomViewport }
  private readonly pointers = new Map<number, { x: number; y: number }>()
  private dragging = false

  constructor(
    private readonly element: HTMLElement,
    private readonly onChange: (viewport: ChartZoomViewport) => void,
    private readonly options: ChartZoomOptions = {},
  ) {
    const listen = <K extends keyof HTMLElementEventMap>(
      type: K,
      handler: (event: HTMLElementEventMap[K]) => void,
      listenerOptions?: AddEventListenerOptions,
    ) => {
      element.addEventListener(type, handler, { ...listenerOptions, signal: this.events.signal })
    }

    listen('wheel', event => this.onWheel(event), { passive: false })
    listen('pointerdown', event => this.onPointerDown(event))
    listen('pointermove', event => this.onPointerMove(event))
    listen('pointerup', event => this.onPointerEnd(event))
    listen('pointercancel', event => this.onPointerEnd(event))
    listen('keydown', event => this.onKeyDown(event))
  }

  getViewport(): ChartZoomViewport {
    return this.viewport
  }

  setViewport(next: ChartZoomViewport) {
    const clamped = clampZoomViewport(next, this.options.minScale, this.options.maxScale)
    if (viewportsEqual(clamped, this.viewport)) return
    this.viewport = clamped
    this.onChange(clamped)
  }

  zoomIn() {
    this.setViewport(zoomByStep(this.viewport, 'in', this.options))
  }

  zoomOut() {
    this.setViewport(zoomByStep(this.viewport, 'out', this.options))
  }

  pan(deltaX: number, deltaY: number) {
    const step = this.options.panStep ?? 0.15
    this.setViewport(panZoomViewport(this.viewport, deltaX * step, deltaY * step, this.options))
  }

  reset() {
    this.setViewport(initialZoomViewport)
  }

  dispose() {
    this.events.abort()
    this.pointers.clear()
    this.dragging = false
  }

  private onWheel(event: WheelEvent) {
    if (isInteractiveTarget(event.target)) return
    const rect = this.element.getBoundingClientRect()
    if (!(rect.width > 0 && rect.height > 0)) return
    const sensitivity = this.options.wheelFactor ?? 0.002
    const delta = clamp(-event.deltaY * sensitivity, -0.5, 0.5)
    if (delta === 0) return
    const factor = Math.exp(delta)
    const anchorX = clamp((event.clientX - rect.left) / rect.width, 0, 1)
    const anchorY = clamp((event.clientY - rect.top) / rect.height, 0, 1)
    const next = zoomAround(this.viewport, factor, anchorX, anchorY, this.options)
    if (!viewportsEqual(next, this.viewport)) {
      event.preventDefault()
      this.viewport = next
      this.onChange(next)
    }
  }

  private onPointerDown(event: PointerEvent) {
    if (isInteractiveTarget(event.target)) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (this.pointers.size >= 2 || isZoomed(this.viewport)) {
      this.dragging = true
      try { this.element.setPointerCapture?.(event.pointerId) } catch { /* jsdom or synthetic event */ }
    }
  }

  private onPointerMove(event: PointerEvent) {
    const previous = this.pointers.get(event.pointerId)
    if (!previous) return
    const rect = this.element.getBoundingClientRect()
    if (!(rect.width > 0 && rect.height > 0)) return

    if (this.pointers.size >= 2) {
      const entries = [...this.pointers.entries()]
      const otherEntry = entries.find(([id]) => id !== event.pointerId)
      if (!otherEntry) return
      const other = otherEntry[1]
      const prevDistance = Math.hypot(previous.x - other.x, previous.y - other.y)
      const nextDistance = Math.hypot(event.clientX - other.x, event.clientY - other.y)
      const prevMidX = (previous.x + other.x) / 2
      const prevMidY = (previous.y + other.y) / 2
      const nextMidX = (event.clientX + other.x) / 2
      const nextMidY = (event.clientY + other.y) / 2

      this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      let next = this.viewport
      if (prevDistance > 1 && nextDistance > 1) {
        const anchorX = clamp((nextMidX - rect.left) / rect.width, 0, 1)
        const anchorY = clamp((nextMidY - rect.top) / rect.height, 0, 1)
        next = zoomAround(next, nextDistance / prevDistance, anchorX, anchorY, this.options)
      }
      const dx = (prevMidX - nextMidX) / rect.width
      const dy = (prevMidY - nextMidY) / rect.height
      next = panZoomViewport(next, dx, dy, this.options)
      this.setViewport(next)
      return
    }

    const dx = previous.x - event.clientX
    const dy = previous.y - event.clientY
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (!this.dragging || !isZoomed(this.viewport)) return
    this.setViewport(panZoomViewport(this.viewport, dx / rect.width, dy / rect.height, this.options))
  }

  private onPointerEnd(event: PointerEvent) {
    this.pointers.delete(event.pointerId)
    if (this.pointers.size === 0) this.dragging = false
  }

  private onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.metaKey || event.ctrlKey) return
    if (event.key === '+' || event.key === '=') {
      event.preventDefault()
      this.zoomIn()
      return
    }
    if (event.key === '-' || event.key === '_') {
      event.preventDefault()
      this.zoomOut()
      return
    }
    if (event.key === '0' && isZoomed(this.viewport)) {
      event.preventDefault()
      this.reset()
      return
    }
    if (!event.shiftKey || !isZoomed(this.viewport)) return
    // rtl: the plot is always left to right, so arrows move the way they point.
    switch (event.key) {
      case 'ArrowLeft': event.preventDefault(); this.pan(-1, 0); break
      case 'ArrowRight': event.preventDefault(); this.pan(1, 0); break
      case 'ArrowUp': event.preventDefault(); this.pan(0, -1); break
      case 'ArrowDown': event.preventDefault(); this.pan(0, 1); break
      default: break
    }
  }
}
