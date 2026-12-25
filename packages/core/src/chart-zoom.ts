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
  /** Zoom per pixel of a wheel turn with Ctrl or Cmd, or of a touchpad pinch. Defaults to 0.01. */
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

/** Positions `[first, end)` of the items in a zoomed part, for items of equal width such as bars. */
export function zoomVisibleItems(count: number, origin: number, scale: number): [number, number] {
  if (count <= 1) return [0, count]
  // Rounding first: 0.6 of ten items must not become eleven because of a binary fraction.
  const [first, last] = zoomVisibleDomain(0, count, origin, scale).map(roundZoom) as [number, number]
  const start = clamp(Math.floor(first), 0, count - 1)
  return [start, clamp(Math.ceil(last), start + 1, count)]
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

/** The smallest move of the visible part that shows the place, with a little room around it. */
export function revealInViewport(viewport: ChartZoomViewport, place: { x: number; y: number }): ChartZoomViewport {
  const along = (origin: number, scale: number, target: number) => {
    const span = 1 / scale
    const margin = span * 0.05
    return target < origin ? target - margin : target > origin + span ? target - span + margin : origin
  }
  return clampZoomViewport({
    ...viewport,
    x: along(viewport.x, viewport.scaleX, place.x),
    y: along(viewport.y, viewport.scaleY, place.y),
  }, 1, Infinity)
}

/** Whether a place of the whole drawing, from 0 to 1 on both axes, lies in the visible part. */
export function isInViewport(viewport: ChartZoomViewport, { x, y }: { x: number; y: number }): boolean {
  const slack = 1e-6
  return x >= viewport.x - slack && x <= viewport.x + 1 / viewport.scaleX + slack
    && y >= viewport.y - slack && y <= viewport.y + 1 / viewport.scaleY + slack
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest('button, a, summary, .chart-tooltip, .chart-toolbar'))
}

export interface ChartZoomControllerOptions extends ChartZoomOptions {
  /** The part of the element that zooms, in client coordinates, for example without the axes. Defaults to the element. */
  area?: () => { left: number; top: number; width: number; height: number } | undefined
  /** Place that keyboard and button zoom keeps still, from 0 to 1 in the visible part. Defaults to the center. */
  anchor?: () => { x: number; y: number } | undefined
}

/**
 * Zoom and pan of a chart plot by wheel, pointer, touch, and keyboard. Scrolling the page always works:
 * the wheel zooms only with Ctrl or Cmd (a touchpad pinch reports Ctrl as well), and one finger moves a zoomed chart
 * sideways when the element has `touch-action: pan-y`. Two fingers zoom and move in every direction.
 */
export class ChartZoomController {
  private readonly events = new AbortController()
  private viewport: ChartZoomViewport = { ...initialZoomViewport }
  private readonly pointers = new Map<number, { x: number; y: number }>()
  private dragging = false

  constructor(
    private readonly element: HTMLElement,
    /** `step` is a single key press or button; `gesture` repeats many times a second and should not be announced. */
    private readonly onChange: (viewport: ChartZoomViewport, source: 'step' | 'gesture') => void,
    private options: ChartZoomControllerOptions = {},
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
    listen('lostpointercapture', event => this.onPointerEnd(event))
    // Without capture the release can happen elsewhere, and the pointer would count as pressed forever.
    listen('pointerleave', event => { if (!this.dragging) this.onPointerEnd(event) })
    listen('keydown', event => this.onKeyDown(event))
  }

  getViewport(): ChartZoomViewport {
    return this.viewport
  }

  /** Whether two or more fingers are on the chart. */
  isPinching(): boolean {
    return this.pointers.size >= 2
  }

  setOptions(options: ChartZoomControllerOptions) {
    this.options = options
  }

  setViewport(next: ChartZoomViewport, source: 'step' | 'gesture' = 'step') {
    const clamped = clampZoomViewport(next, this.options.minScale, this.options.maxScale)
    if (viewportsEqual(clamped, this.viewport)) return
    this.viewport = clamped
    this.onChange(clamped, source)
  }

  zoomIn() {
    this.zoomStep('in')
  }

  zoomOut() {
    this.zoomStep('out')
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

  private zoomStep(direction: 'in' | 'out') {
    const step = Math.max(1.05, safeNumber(this.options.step ?? 1.5, 1.5))
    const { x, y } = this.options.anchor?.() ?? { x: 0.5, y: 0.5 }
    this.setViewport(zoomAround(this.viewport, direction === 'in' ? step : 1 / step, x, y, this.options))
  }

  private area() {
    const area = this.options.area?.() ?? this.element.getBoundingClientRect()
    return area.width > 0 && area.height > 0 ? area : undefined
  }

  private onWheel(event: WheelEvent) {
    if (!event.ctrlKey && !event.metaKey) return
    const area = this.area()
    if (!area) return
    // Also at a limit: the browser would zoom the whole page in the middle of a pinch.
    event.preventDefault()
    const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? area.height : 1)
    const factor = Math.exp(clamp(-pixels * (this.options.wheelFactor ?? 0.01), -0.5, 0.5))
    const anchorX = clamp((event.clientX - area.left) / area.width, 0, 1)
    const anchorY = clamp((event.clientY - area.top) / area.height, 0, 1)
    this.setViewport(zoomAround(this.viewport, factor, anchorX, anchorY, this.options), 'gesture')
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
    const rect = this.area()
    if (!rect) return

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
      this.setViewport(next, 'gesture')
      return
    }

    const dx = previous.x - event.clientX
    const dy = previous.y - event.clientY
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (!this.dragging || !isZoomed(this.viewport)) return
    this.setViewport(panZoomViewport(this.viewport, dx / rect.width, dy / rect.height, this.options), 'gesture')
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
