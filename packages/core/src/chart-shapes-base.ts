import { clamp, emptyPoint, round } from './chart.js'
import type { ChartColor, ChartKey, ChartOptions, ChartPattern, ChartPoint, ChartTable, ChartValue } from './chart.js'
import { downloadChartCsv, downloadChartPng, downloadChartSvg, sanitizeExportFilename } from './chart-export.js'
import { ChartZoomController, initialZoomViewport, isZoomed, zoomPercent } from './chart-zoom.js'
import type { ChartZoomAxis, ChartZoomOptions, ChartZoomViewport } from './chart-zoom.js'
import { observeElementSize } from './element-size.js'
import { observeInteractOutside } from './interact-outside.js'

export type ChartShapeType = 'histogram' | 'scatter' | 'gauge' | 'funnel' | 'treemap' | 'live'

export interface ChartShapeSummary {
  type: ChartShapeType
  series: number
  points: number
  min?: string
  max?: string
  total?: string
  value?: string
  mean?: string
  missing?: number
  zone?: string
  bins?: number
}

/** Every string a shape chart adds on its own. Override them to localize it. */
export interface ChartShapeLabels {
  dataTable: string
  empty: string
  missing: string
  category: string
  value: string
  share: string
  total: string
  explore: string
  bin: string
  count: string
  density: string
  series: string
  x: string
  y: string
  size: string
  stage: string
  conversion: string
  overallShare: string
  group: string
  item: string
  metric: string
  target: string
  zone: string
  range: (from: string, to: string) => string
  zoomIn: string
  zoomOut: string
  zoomReset: string
  panLeft: string
  panRight: string
  zoomLevel: (percent: number) => string
  exportSvg: string
  exportPng: string
  exportCsv: string
  exportDone: (format: string) => string
  exportFailed: string
  pause: string
  resume: string
  liveStatus: (paused: boolean, buffered: number) => string
  summary: (summary: ChartShapeSummary) => string
}

export interface ChartShapeOptions extends Omit<ChartOptions, 'labels'> {
  labels?: Partial<ChartShapeLabels>
  /** Enable mouse wheel, touch pinch/drag, keyboard, and button zoom/pan controls. */
  zoomable?: boolean
  /** Fine-tune zoom limits and step size when `zoomable` is enabled. */
  zoomOptions?: ChartZoomOptions
  /** Show SVG, PNG, and CSV export buttons in the chart toolbar. */
  exportable?: boolean
  /** Base filename for exported files (defaults to the sanitized chart label). */
  exportFilename?: string
}

export interface ChartShapeMark {
  key: string
  kind:
    | 'line'
    | 'marker'
    | 'bar'
    | 'slice'
    | 'texture'
    | 'dot'
    | 'cell'
    | 'zero'
    | 'missing'
    | 'outline'
    | 'track'
    | 'arc'
    | 'needle'
    | 'target'
    | 'stage'
    | 'tile'
  color: string
  d: string
  fill?: string
  level?: number
}

export interface ChartShapeText {
  key: string
  x: number
  y: number
  text: string
  anchor: 'start' | 'middle' | 'end'
  role?: 'axis' | 'title' | 'tile' | 'tile-sub' | 'stage' | 'gauge-tick' | 'gauge-value' | 'gauge-sub'
}

export interface ChartShapeKey {
  key: string
  label: string
  value?: string
  marks: ChartShapeMark[]
}

export interface ChartShapePoint extends Omit<ChartPoint, 'rows' | 'marks'> {
  rows: ChartShapeKey[]
  marks: ChartShapeMark[]
}

export interface ChartShapeMeter {
  value: number
  min: number
  max: number
  label: string
  valueText: string
}

export interface ChartShapeToolbar {
  zoomable: boolean
  exportable: boolean
  live: boolean
  labels: {
    zoomIn: string
    zoomOut: string
    zoomReset: string
    panLeft: string
    panRight: string
    exportSvg: string
    exportPng: string
    exportCsv: string
    pause: string
    resume: string
  }
}

export interface ChartShapeView {
  type: ChartShapeType
  label: string
  description?: string
  hideLabel: boolean
  titleId: string
  descriptionId: string
  imageLabel: string
  exploreLabel: string
  width: number
  height: number
  viewBox: string
  patterns: ChartPattern[]
  grid: { key: string; d: string; baseline: boolean }[]
  axis: ChartShapeText[]
  marks: ChartShapeMark[]
  shapeLabels: ChartShapeText[]
  legend: ChartShapeKey[]
  center?: { label: string; value: string }
  meter?: ChartShapeMeter
  empty?: string
  tableLabel: string
  table?: ChartTable
  toolbar: ChartShapeToolbar
  zoomAxis: ChartZoomAxis
  zoomOptions?: ChartZoomOptions
  zoomAnnouncement: (viewport: ChartZoomViewport) => string
  liveStatusText?: (paused: boolean, buffered: number) => string
  exportFilename: string
  exportDone: (format: string) => string
  exportFailed: string
  /** Stabilized Y-axis domain returned by `liveChartView` for reuse on the next tick. */
  domain?: readonly [number, number]
  count: number
  lastIndex: number
  point: (index: number) => ChartShapePoint
  indexAt: (x: number, y: number) => number | null | undefined
  move?: (index: number, key: string, toEdge: boolean) => number | undefined
}

export const defaultShapeLabels: ChartShapeLabels = {
  dataTable: 'Data table',
  empty: 'No data to display',
  missing: 'No data',
  category: 'Category',
  value: 'Value',
  share: 'Share',
  total: 'Total',
  explore: 'Explore values',
  bin: 'Bin',
  count: 'Count',
  density: 'Density',
  series: 'Series',
  x: 'X',
  y: 'Y',
  size: 'Size',
  stage: 'Stage',
  conversion: 'Step conversion',
  overallShare: 'Of first step',
  group: 'Group',
  item: 'Item',
  metric: 'Metric',
  target: 'Target',
  zone: 'Zone',
  range: (from, to) => (/^[-−]/.test(from) || /^[-−]/.test(to) ? `${from} – ${to}` : `${from}–${to}`),
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoomReset: 'Reset zoom',
  panLeft: 'Pan left',
  panRight: 'Pan right',
  zoomLevel: percent => `Zoom ${percent}%`,
  exportSvg: 'Save SVG',
  exportPng: 'Save PNG',
  exportCsv: 'Export CSV',
  exportDone: format => `Saved as ${format}`,
  exportFailed: 'Export failed',
  pause: 'Pause live updates',
  resume: 'Resume live updates',
  liveStatus: (paused, buffered) => (paused
    ? buffered > 0 ? `Live updates paused, ${buffered} buffered` : 'Live updates paused'
    : 'Live updates active'),
  summary: ({ type, series, points, min, max, total, value, mean, missing, zone, bins }) => {
    const noun = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
    const range = min === undefined ? '' : `, values from ${min} to ${max}`
    const gaps = missing ? `, ${noun(missing, 'value', 'values')} missing` : ''
    switch (type) {
      case 'histogram':
        return `Histogram of ${noun(points, 'value', 'values')} in ${noun(bins ?? 0, 'bin', 'bins')}${range}${mean ? `, mean ${mean}` : ''}${gaps}`
      case 'scatter':
        return `Scatter chart with ${noun(series, 'series', 'series')} and ${noun(points, 'point', 'points')}${range}`
      case 'gauge':
        return value === undefined
          ? 'Gauge with no value'
          : `Gauge at ${value}${min === undefined ? '' : ` on a scale from ${min} to ${max}`}${zone ? `, ${zone}` : ''}`
      case 'funnel':
        return `Funnel chart with ${noun(points, 'stage', 'stages')}${total === undefined ? '' : `, starting at ${total}`}`
      case 'treemap':
        return `Treemap with ${noun(points, 'item', 'items')}${total === undefined ? '' : `, total ${total}`}`
      case 'live':
        return `Live chart with ${noun(series, 'series', 'series')} and ${noun(points, 'sample', 'samples')}${range}`
    }
  },
}

export function resolveShapeLabels(options: Pick<ChartShapeOptions, 'labels'>): ChartShapeLabels {
  const labels = { ...defaultShapeLabels }
  for (const [key, value] of Object.entries(options.labels ?? {})) {
    if (value !== undefined) Object.assign(labels, { [key]: value })
  }
  return labels
}

/** Framework ids may contain colons or other characters invalid in SVG `url(#…)`. */
export const safeShapeId = (id: string) => `chart-shape-${id.replace(/[^\w-]/g, '_')}`

export function shapeFrame(
  options: ChartShapeOptions,
  id: string,
  labels: ChartShapeLabels,
  summary: ChartShapeSummary,
  zoomAxis: ChartZoomAxis = 'both',
  live = false,
) {
  const base = safeShapeId(id)
  return {
    type: summary.type,
    label: options.label,
    description: options.description || undefined,
    hideLabel: options.hideLabel === true,
    titleId: `${base}-title`,
    descriptionId: `${base}-description`,
    imageLabel: `${options.label}. ${labels.summary(summary)}`,
    exploreLabel: `${options.label}. ${labels.explore}`,
    tableLabel: labels.dataTable,
    toolbar: {
      zoomable: options.zoomable === true,
      exportable: options.exportable === true,
      live,
      labels: {
        zoomIn: labels.zoomIn,
        zoomOut: labels.zoomOut,
        zoomReset: labels.zoomReset,
        panLeft: labels.panLeft,
        panRight: labels.panRight,
        exportSvg: labels.exportSvg,
        exportPng: labels.exportPng,
        exportCsv: labels.exportCsv,
        pause: labels.pause,
        resume: labels.resume,
      },
    },
    zoomAxis,
    zoomOptions: options.zoomOptions,
    zoomAnnouncement: (viewport: ChartZoomViewport) => labels.zoomLevel(zoomPercent(viewport)),
    liveStatusText: live ? labels.liveStatus : undefined,
    exportFilename: options.exportFilename || sanitizeExportFilename(options.label || summary.type, 'csv').replace(/\.csv$/, ''),
    exportDone: labels.exportDone,
    exportFailed: labels.exportFailed,
  }
}

export const emptyShapePoint = (valueText: string): ChartShapePoint => emptyPoint(valueText) as ChartShapePoint

// ── Shared non-color identity: marker shapes & SVG textures ──

const MARKER_SHAPES: (readonly (readonly [number, number])[])[] = [
  [],
  [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]],
  [[0, -1.15], [1.1, 0.85], [-1.1, 0.85]],
  [[0, -1.25], [1.25, 0], [0, 1.25], [-1.25, 0]],
  [[-1.1, -0.85], [1.1, -0.85], [0, 1.15]],
  [[-0.4, -1.2], [0.4, -1.2], [0.4, -0.4], [1.2, -0.4], [1.2, 0.4], [0.4, 0.4], [0.4, 1.2], [-0.4, 1.2], [-0.4, 0.4], [-1.2, 0.4], [-1.2, -0.4], [-0.4, -0.4]],
  [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]],
  [[-1.25, 0], [-0.6, -1.1], [0.6, -1.1], [1.25, 0], [0.6, 1.1], [-0.6, 1.1]],
]

/** Shapes 0–7 are solid; 8–15 repeat them hollow so series stay distinct without color. */
export function shapeMarkerPath(shape: number, x: number, y: number, radius: number): string {
  const points = MARKER_SHAPES[shape % 8]!
  const outline = (size: number, reverse: boolean) => {
    if (points.length === 0) {
      const arc = `a${round(size)} ${round(size)} 0 1 ${reverse ? 1 : 0}`
      return `M${round(x - size)} ${round(y)}${arc} ${round(size * 2)} 0${arc} ${round(-size * 2)} 0Z`
    }
    const path = points.map(([dx, dy]) => `${round(x + dx * size)} ${round(y + dy * size)}`)
    return `M${(reverse ? path.reverse() : path).join('L')}Z`
  }
  return outline(radius, false) + (shape < 8 ? '' : outline(radius / 2, true))
}

const TEXTURES: { size: number; d: string }[] = [
  { size: 0, d: '' },
  { size: 8, d: 'M-2 2L2 -2M0 8L8 0M6 10L10 6' },
  { size: 8, d: 'M-2 6L2 10M0 0L8 8M6 -2L10 2' },
  { size: 6, d: 'M3 2.5V3.5' },
  { size: 10, d: 'M0 0L10 10M0 10L10 0' },
  { size: 8, d: 'M0 6L4 2L8 6' },
  { size: 10, d: 'M3 3H7V7H3Z' },
  { size: 14, d: 'M-2 2L2 -2M0 14L14 0M12 16L16 12' },
  { size: 6, d: 'M3 0V6' },
  { size: 6, d: 'M0 3H6' },
  { size: 10, d: 'M5 0V10M0 5H10' },
  { size: 10, d: 'M5 2L8 8H2Z' },
  { size: 14, d: 'M-2 12L2 16M0 0L14 14M12 -2L16 2' },
  { size: 10, d: 'M5 2.5V7.5M2.5 5H7.5' },
  { size: 8, d: 'M2 1V4M6 5V8' },
  { size: 12, d: 'M6 5.5V6.5' },
]

export interface ShapeIdentity {
  color: string
  shape: number
}

/** Assigns unique color slots (1–8, then `other`) and unique shapes/textures (0–15). */
export function shapeIdentities(colors: readonly (ChartColor | undefined)[]): ShapeIdentity[] {
  const slots: (number | undefined)[] = colors.map(color => (Number.isInteger(color) && color! >= 1 && color! <= 8 ? color : undefined))
  const taken = new Set(slots)
  slots.forEach((slot, index) => {
    if (slot || index >= 8 || taken.has(index + 1)) return
    slots[index] = index + 1
    taken.add(index + 1)
  })
  const shapes = new Set<number>()
  return slots.map((assigned, index) => {
    const slot = assigned ?? [1, 2, 3, 4, 5, 6, 7, 8].find(candidate => !taken.has(candidate))
    if (slot) taken.add(slot)
    const own = slot && !shapes.has(slot - 1) ? slot - 1 : undefined
    const shape = own ?? [8, 9, 10, 11, 12, 13, 14, 15].find(candidate => !shapes.has(candidate)) ?? index % 16
    shapes.add(shape)
    return { color: slot ? String(slot) : 'other', shape }
  })
}

export class ShapeTextures {
  private readonly used = new Map<number, ChartPattern>()
  constructor(private readonly id: string) {}

  fill(kind: ChartShapeMark['kind'], key: string, { color, shape }: ShapeIdentity, d: string): ChartShapeMark[] {
    const mark: ChartShapeMark = { key, kind, color, d }
    if (shape === 0) return [mark]
    const id = `${this.id}-texture-${shape}`
    if (!this.used.has(shape)) this.used.set(shape, { id, ...TEXTURES[shape]! })
    return [mark, { key: `${key}-texture`, kind: 'texture', color, d, fill: `url(#${id})` }]
  }

  swatch(kind: ChartShapeMark['kind'], key: string, style: ShapeIdentity): ChartShapeMark[] {
    return this.fill(kind, key, style, 'M4 1H12A3 3 0 0 1 15 4V12A3 3 0 0 1 12 15H4A3 3 0 0 1 1 12V4A3 3 0 0 1 4 1Z')
  }

  get patterns(): ChartPattern[] {
    return [...this.used.values()]
  }
}

export const asChartKey = (key: ChartShapeKey): ChartKey => key as unknown as ChartKey
export const toFiniteNumber = (value: ChartValue): number | undefined =>
  (typeof value === 'number' && Number.isFinite(value) ? value : undefined)

// ── Shared interactive controller (exploration + zoom + export + live pause) ──

export interface ChartShapeState {
  index: number
  active: boolean
  width?: number
  zoom: ChartZoomViewport
  paused: boolean
  announcement: string
}

export const initialChartShapeState: ChartShapeState = {
  index: 0,
  active: false,
  zoom: initialZoomViewport,
  paused: false,
  announcement: '',
}

// rtl: the plot is always left to right, so arrows move the way they point.
const explorationKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])

export interface ChartShapeControllerCallbacks {
  onStateChange: (state: ChartShapeState) => void
  onPausedChange?: (paused: boolean) => void
  onExport?: (format: 'svg' | 'png' | 'csv', filename: string) => void
}

/**
 * Shared DOM controller for Histogram, ScatterChart, Gauge, FunnelChart, Treemap, and LiveChart.
 * Owns pointer/keyboard exploration, ResizeObserver width measurement, optional ChartZoomController,
 * toolbar actions (zoom/pan/reset, SVG/PNG/CSV export, live pause/resume), and full cleanup.
 */
export class ChartShapeController {
  private readonly events = new AbortController()
  private readonly plot: HTMLElement
  private state: ChartShapeState = initialChartShapeState
  private stopSize: (() => void) | undefined
  private stopActive: (() => void) | undefined
  private zoomController: ChartZoomController | undefined

  constructor(
    private readonly root: Element,
    private readonly view: () => ChartShapeView,
    private readonly callbacks: ChartShapeControllerCallbacks,
  ) {
    const plot = root.querySelector<HTMLElement>('.chart-plot')
    if (!plot) throw new Error('A chart needs a .chart-plot element')
    this.plot = plot

    const listenPlot = <K extends keyof HTMLElementEventMap>(type: K, listener: (event: HTMLElementEventMap[K]) => void) =>
      plot.addEventListener(type, listener, { signal: this.events.signal })

    listenPlot('input', event => {
      event.stopPropagation()
      this.set({ index: Number(this.cursor()?.value ?? 0), active: true })
    })
    listenPlot('change', event => event.stopPropagation())
    listenPlot('focusin', () => this.set({ active: true }))
    listenPlot('focusout', () => this.set({ active: false }))
    listenPlot('keydown', event => {
      // Shift+Arrow and +/-/0 belong to zoom when zoomable.
      const currentView = this.view()
      if (currentView.toolbar.zoomable && (event.key === '+' || event.key === '=' || event.key === '-' || event.key === '_'
        || (event.key === '0' && isZoomed(this.state.zoom))
        || (event.shiftKey && isZoomed(this.state.zoom) && explorationKeys.has(event.key)))) {
        return
      }
      const next = event.altKey || event.metaKey
        ? undefined
        : currentView.move?.(Math.min(this.state.index, currentView.lastIndex), event.key, event.ctrlKey)
      if (next !== undefined) {
        event.preventDefault()
        this.set({ index: next, active: true })
        return
      }
      if (explorationKeys.has(event.key)) this.set({ active: true })
    })
    listenPlot('mousedown', event => { if (this.focused()) event.preventDefault() })
    listenPlot('pointermove', event => this.explore(event))
    listenPlot('pointerdown', event => this.explore(event))
    listenPlot('pointerleave', event => {
      if (event.pointerType !== 'touch') this.release()
    })

    // Toolbar button clicks delegated from figure root.
    root.addEventListener('click', event => {
      const button = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-chart-action]') : null
      if (!button) return
      const action = button.dataset.chartAction
      if (action) void this.handleAction(action)
    }, { signal: this.events.signal })

    if (view().type !== 'gauge') {
      this.resize(plot.clientWidth)
      this.stopSize = observeElementSize(plot, ({ width }) => this.resize(width))
    }

    this.syncZoomController()
  }

  syncZoomController() {
    const currentView = this.view()
    const shouldZoom = currentView.toolbar.zoomable
    if (shouldZoom && !this.zoomController) {
      this.zoomController = new ChartZoomController(
        this.plot,
        viewport => {
          this.set({ zoom: viewport, announcement: this.view().zoomAnnouncement(viewport) })
        },
        { axis: currentView.zoomAxis, ...currentView.zoomOptions },
      )
    } else if (!shouldZoom && this.zoomController) {
      this.zoomController.dispose()
      this.zoomController = undefined
      if (isZoomed(this.state.zoom)) this.set({ zoom: initialZoomViewport })
    }
  }

  syncPaused(paused: boolean) {
    if (this.state.paused !== paused) this.set({ paused })
  }

  dispose() {
    this.events.abort()
    this.zoomController?.dispose()
    this.zoomController = undefined
    this.stopSize?.()
    this.stopActive?.()
    this.stopActive = undefined
  }

  private async handleAction(action: string) {
    const currentView = this.view()
    this.syncZoomController()
    switch (action) {
      case 'zoom-in': this.zoomController?.zoomIn(); break
      case 'zoom-out': this.zoomController?.zoomOut(); break
      case 'zoom-reset': this.zoomController?.reset(); break
      case 'pan-left': this.zoomController?.pan(-1, 0); break
      case 'pan-right': this.zoomController?.pan(1, 0); break
      case 'toggle-pause': {
        const nextPaused = !this.state.paused
        const announcement = currentView.liveStatusText?.(nextPaused, 0) ?? ''
        this.set({ paused: nextPaused, announcement })
        this.callbacks.onPausedChange?.(nextPaused)
        break
      }
      case 'export-csv': {
        if (!currentView.table) return
        const filename = `${currentView.exportFilename}.csv`
        downloadChartCsv(currentView.table, filename, undefined, this.root.ownerDocument)
        this.set({ announcement: currentView.exportDone('CSV') })
        this.callbacks.onExport?.('csv', filename)
        break
      }
      case 'export-svg': {
        const svg = this.plot.querySelector<SVGSVGElement>('svg.chart-image')
        if (!svg) return
        const filename = `${currentView.exportFilename}.svg`
        downloadChartSvg(svg, filename, { title: currentView.label })
        this.set({ announcement: currentView.exportDone('SVG') })
        this.callbacks.onExport?.('svg', filename)
        break
      }
      case 'export-png': {
        const svg = this.plot.querySelector<SVGSVGElement>('svg.chart-image')
        if (!svg) return
        const filename = `${currentView.exportFilename}.png`
        try {
          await downloadChartPng(svg, filename, { title: currentView.label })
          this.set({ announcement: currentView.exportDone('PNG') })
          this.callbacks.onExport?.('png', filename)
        } catch {
          this.set({ announcement: currentView.exportFailed })
        }
        break
      }
      default: break
    }
  }

  private cursor() {
    return this.plot.querySelector<HTMLInputElement>('.chart-cursor')
  }

  private focused() {
    const cursor = this.cursor()
    return cursor !== null && cursor.ownerDocument.activeElement === cursor
  }

  private explore(event: PointerEvent) {
    if (event.target instanceof Element && event.target.closest('.chart-tooltip, .chart-toolbar')) return
    const image = this.plot.querySelector<SVGSVGElement>('.chart-image')
    if (!image) return
    const box = image.getBoundingClientRect()
    const currentView = this.view()
    const vb = currentView.viewBox.split(/\s+/).map(Number)
    const vbX = vb.length === 4 && Number.isFinite(vb[0]) ? vb[0]! : 0
    const vbY = vb.length === 4 && Number.isFinite(vb[1]) ? vb[1]! : 0
    const vbW = vb.length === 4 && Number.isFinite(vb[2]) && vb[2]! > 0 ? vb[2]! : currentView.width
    const vbH = vb.length === 4 && Number.isFinite(vb[3]) && vb[3]! > 0 ? vb[3]! : currentView.height
    const scale = Math.min(box.width / vbW, box.height / vbH)
    if (!(scale > 0)) return
    const x = vbX + (event.clientX - box.left - (box.width - vbW * scale) / 2) / scale
    const y = vbY + (event.clientY - box.top - (box.height - vbH * scale) / 2) / scale
    const index = currentView.indexAt(x, y)
    if (index === undefined) this.release()
    else if (index !== null) this.set({ index, active: true })
  }

  private release() {
    if (!this.focused()) this.set({ active: false })
  }

  private resize(measured: number) {
    const width = Math.round(measured)
    if (width > 0) this.set({ width })
  }

  private set(change: Partial<ChartShapeState>) {
    const next: ChartShapeState = { ...this.state, ...change }
    if (
      next.index === this.state.index
      && next.active === this.state.active
      && next.width === this.state.width
      && next.paused === this.state.paused
      && next.announcement === this.state.announcement
      && next.zoom.x === this.state.zoom.x
      && next.zoom.y === this.state.zoom.y
      && next.zoom.scaleX === this.state.zoom.scaleX
      && next.zoom.scaleY === this.state.zoom.scaleY
    ) return
    this.state = next
    if (next.active) this.watchDismissal()
    else {
      this.stopActive?.()
      this.stopActive = undefined
    }
    this.callbacks.onStateChange(next)
  }

  private watchDismissal() {
    if (this.stopActive) return
    const events = new AbortController()
    this.plot.ownerDocument.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented || this.view().count === 0) return
      event.preventDefault()
      this.set({ active: false })
    }, { capture: true, signal: events.signal })
    const stopOutside = observeInteractOutside(() => [this.plot], () => this.release())
    this.stopActive = () => { events.abort(); stopOutside() }
  }
}

/** Shared rectangle path helper for bars, tiles, and highlights. */
export function rectPath(x: number, y: number, width: number, height: number, radius = 0): string {
  const w = Math.max(0, width)
  const h = Math.max(0, height)
  const r = clamp(radius, 0, Math.min(w / 2, h / 2))
  if (r <= 0) {
    return `M${round(x)} ${round(y)}H${round(x + w)}V${round(y + h)}H${round(x)}Z`
  }
  return `M${round(x + r)} ${round(y)}H${round(x + w - r)}Q${round(x + w)} ${round(y)} ${round(x + w)} ${round(y + r)}V${
    round(y + h - r)}Q${round(x + w)} ${round(y + h)} ${round(x + w - r)} ${round(y + h)}H${
    round(x + r)}Q${round(x)} ${round(y + h)} ${round(x)} ${round(y + h - r)}V${
    round(y + r)}Q${round(x)} ${round(y)} ${round(x + r)} ${round(y)}Z`
}
