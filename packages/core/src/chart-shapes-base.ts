import { clamp, emptyPoint, round, safeId } from './chart.js'
import type { ChartMark, ChartOptions, ChartPattern, ChartPoint, ChartSummary, ChartTable } from './chart.js'
import { downloadChartCsv, downloadChartPng, downloadChartSvg, sanitizeExportFilename } from './chart-export.js'
import type { ChartCsvData } from './chart-export.js'
import { labelTable, pageLocale } from './i18n/labels.js'
import type { LiveChartMemory } from './live-chart.js'
import { ChartZoomController, initialZoomViewport, isInViewport, isZoomed, revealInViewport, zoomPercent } from './chart-zoom.js'
import type { ChartZoomAxis, ChartZoomOptions, ChartZoomViewport } from './chart-zoom.js'
import type { I18nContextValue } from './i18n/context.js'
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
  /** Histogram values outside the explicit bin borders; they are not drawn. */
  outside?: number
}

/** Every string of the zoom, pause, and export controls. */
export interface ChartControlLabels {
  /** Name of the group of buttons. */
  controls: string
  zoomIn: string
  zoomOut: string
  zoomReset: string
  panLeft: string
  panRight: string
  panUp: string
  panDown: string
  zoomLevel: (percent: number) => string
  exportSvg: string
  exportPng: string
  exportCsv: string
  exportDone: (format: string) => string
  exportFailed: string
}

/** Every string a shape chart adds on its own. Override them to localize it. */
export interface ChartShapeLabels extends ChartControlLabels {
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
  scale: string
  /** Added to a scatter point that covers others. */
  overlapping: (count: number) => string
  range: (from: string, to: string) => string
  pause: string
  resume: string
  liveStatus: (paused: boolean, buffered: number) => string
  summary: (summary: ChartShapeSummary) => string
}

export interface ChartExportOptions {
  /** Show buttons that save the chart as an SVG or PNG picture and its raw numbers as CSV. */
  exportable?: boolean
  /** Base filename for exported files (defaults to the chart label). */
  exportFilename?: string
}

export interface ChartShapeOptions extends Omit<ChartOptions, 'labels'>, ChartExportOptions {
  labels?: Partial<ChartShapeLabels>
}

export interface ChartZoomableOptions {
  /**
   * Zoom and move with Ctrl or Cmd and the wheel, a pinch, dragging, the keys `+`, `-`, `0` and Shift with an arrow,
   * or the buttons. A plain wheel and one finger keep scrolling the page.
   */
  zoomable?: boolean
  /** Fine-tune zoom limits and step size when `zoomable` is enabled. */
  zoomOptions?: ChartZoomOptions
}

export interface ZoomableChartOptions extends ChartShapeOptions, ChartZoomableOptions {}

export interface ChartShapeMark extends Omit<ChartMark, 'kind'> {
  kind: ChartMark['kind'] | 'track' | 'arc' | 'needle' | 'stage' | 'tile' | 'node' | 'flow' | 'wick' | 'rise' | 'fall'
}

export interface ChartShapeText {
  key: string
  x: number
  y: number
  text: string
  anchor: 'start' | 'middle' | 'end'
  role?: 'axis' | 'title' | 'tile' | 'tile-sub' | 'stage' | 'gauge-tick' | 'gauge-value' | 'gauge-sub' | 'node'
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
  /** Accessible name of the group. */
  name: string
  labels: ChartControlLabels & Partial<Pick<ChartShapeLabels, 'pause' | 'resume'>>
}

export interface ChartShapeView {
  type: ChartShapeType | ChartSummary['type'] | 'radar' | 'sankey' | 'candlestick' | 'sunburst'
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
  /** The meter already says what the drawing shows, so assistive technology skips the drawing. */
  imageHidden: boolean
  /** Whether the range input leads to more than the drawing and the meter say. Without it there is no Tab stop. */
  explorable: boolean
  empty?: string
  tableLabel: string
  table?: ChartTable
  /** The same data as raw numbers, for the CSV file. */
  csv?: ChartCsvData
  /** Locale of the exported numbers. */
  locale?: string
  toolbar: ChartShapeToolbar
  zoomAxis: ChartZoomAxis
  zoomOptions?: ChartZoomOptions
  zoomAnnouncement: (viewport: ChartZoomViewport) => string
  liveStatusText?: (paused: boolean, buffered: number) => string
  exportFilename: string
  exportDone: (format: string) => string
  exportFailed: string
  /** What a live chart has to remember. Pass it to the next call of `liveChartView`. */
  memory?: LiveChartMemory
  /** Set when the owner controls the pause of a live chart. */
  paused?: boolean
  /** Visible status of a paused live chart. */
  liveStatus?: string
  /** Names of the points of a live chart. The reading position follows its sample while the window moves. */
  samples?: readonly string[]
  /** Part of the drawing that zoom acts on, in view-box units. */
  zoomArea?: { left: number; top: number; right: number; bottom: number }
  /** Place of a point in the whole, unzoomed drawing: 0 to 1 from the left and from the top. */
  position?: (index: number) => { x: number; y: number }
  /** Whether the zoomed part draws a point, also when its middle lies outside. */
  isShown?: (index: number) => boolean
  /** Number of points to explore, also outside the zoomed part. */
  count: number
  lastIndex: number
  point: (index: number) => ChartShapePoint
  indexAt: (x: number, y: number) => number | null | undefined
  move?: (index: number, key: string, toEdge: boolean) => number | undefined
}

const shapeLabels = /* @__PURE__ */ labelTable<ChartShapeLabels>(({ t }) => ({
  dataTable: t('chart.dataTable', 'Data table'),
  empty: t('chart.empty', 'No data to display'),
  missing: t('chart.missing', 'No data'),
  category: t('chart.category', 'Category'),
  value: t('chart.value', 'Value'),
  share: t('chart.share', 'Share'),
  total: t('chart.total', 'Total'),
  explore: t('chart.explore', 'Explore values'),
  controls: t('chartShape.controls', 'Chart controls'),
  bin: t('chartShape.bin', 'Bin'),
  count: t('chartShape.count', 'Count'),
  density: t('chartShape.density', 'Density'),
  series: t('chartShape.series', 'Series'),
  x: 'X',
  y: 'Y',
  size: t('chartShape.size', 'Size'),
  stage: t('chartShape.stage', 'Stage'),
  conversion: t('chartShape.conversion', 'Step conversion'),
  overallShare: t('chartShape.overallShare', 'Of first step'),
  group: t('chartShape.group', 'Group'),
  item: t('chartShape.item', 'Item'),
  metric: t('chartShape.metric', 'Metric'),
  target: t('chartShape.target', 'Target'),
  zone: t('chartShape.zone', 'Zone'),
  scale: t('chartShape.scale', 'Scale'),
  overlapping: count => t('chartShape.overlapping', '{count} more at this place', { count }),
  range: (from, to) => (/^[-−]/.test(from) || /^[-−]/.test(to) ? `${from} – ${to}` : `${from}–${to}`),
  zoomIn: t('chartShape.zoomIn', 'Zoom in'),
  zoomOut: t('chartShape.zoomOut', 'Zoom out'),
  zoomReset: t('chartShape.zoomReset', 'Reset zoom'),
  panLeft: t('chartShape.panLeft', 'Pan left'),
  panRight: t('chartShape.panRight', 'Pan right'),
  panUp: t('chartShape.panUp', 'Pan up'),
  panDown: t('chartShape.panDown', 'Pan down'),
  zoomLevel: percent => t('chartShape.zoomLevel', 'Zoom {percent}%', { percent }),
  exportSvg: t('chartShape.exportSvg', 'Save SVG'),
  exportPng: t('chartShape.exportPng', 'Save PNG'),
  exportCsv: t('chartShape.exportCsv', 'Export CSV'),
  exportDone: format => t('chartShape.exportDone', 'Saved as {format}', { format }),
  exportFailed: t('chartShape.exportFailed', 'The chart could not be saved. Try again.'),
  pause: t('chartShape.pause', 'Pause live updates'),
  resume: t('chartShape.resume', 'Resume live updates'),
  liveStatus: (paused, buffered) => (!paused
    ? t('chartShape.liveActive', 'Live updates active')
    : buffered > 0
      ? t('chartShape.liveBuffered', 'Live updates paused, {count} buffered', { count: buffered })
      : t('chartShape.livePaused', 'Live updates paused')),
  summary: ({ type, series, points, min, max, total, value, mean, missing, zone, bins, outside }) => {
    const values = (count: number) => t('chart.unitValue', { one: '{count} value', other: '{count} values' }, { count })
    const seriesText = () => t('chart.unitSeries', { one: '{count} series', other: '{count} series' }, { count: series })
    const range = min === undefined ? '' : t('chart.valuesRange', ', values from {min} to {max}', { min, max: max ?? '' })
    switch (type) {
      case 'histogram': {
        const average = mean ? t('chartShape.meanValue', ', mean {mean}', { mean }) : ''
        const gaps = missing ? t('chartShape.missingValues', ', {values} missing', { values: values(missing) }) : ''
        const rest = outside ? t('chartShape.outsideValues', ', {values} outside the bins', { values: values(outside) }) : ''
        return t('chartShape.summaryHistogram', 'Histogram of {values} in {bins}{details}', {
          values: values(points),
          bins: t('chartShape.unitBin', { one: '{count} bin', other: '{count} bins' }, { count: bins ?? 0 }),
          details: `${range}${average}${gaps}${rest}`,
        })
      }
      case 'scatter':
        return t('chartShape.summaryScatter', 'Scatter chart with {series} and {points}{details}', {
          series: seriesText(),
          points: t('chartShape.unitPoint', { one: '{count} point', other: '{count} points' }, { count: points }),
          details: range,
        })
      case 'gauge': {
        if (value === undefined) return t('chartShape.summaryGaugeEmpty', 'Gauge with no value')
        const scale = min === undefined ? '' : t('chartShape.scaleRange', ' on a scale from {min} to {max}', { min, max: max ?? '' })
        return t('chartShape.summaryGauge', 'Gauge at {value}{details}', { value, details: `${scale}${zone ? `, ${zone}` : ''}` })
      }
      case 'funnel':
        return t('chartShape.summaryFunnel', 'Funnel chart with {stages}{details}', {
          stages: t('chartShape.unitStage', { one: '{count} stage', other: '{count} stages' }, { count: points }),
          details: total === undefined ? '' : t('chartShape.startingAt', ', starting at {total}', { total }),
        })
      case 'treemap':
        return t('chartShape.summaryTreemap', 'Treemap with {items}{details}', {
          items: t('chart.unitItem', { one: '{count} item', other: '{count} items' }, { count: points }),
          details: total === undefined ? '' : t('chartShape.totalValue', ', total {total}', { total }),
        })
      case 'live':
        return t('chartShape.summaryLive', 'Live chart with {series} and {samples}{details}', {
          series: seriesText(),
          samples: t('chartShape.unitSample', { one: '{count} sample', other: '{count} samples' }, { count: points }),
          details: range,
        })
    }
  },
}))

/** The English texts. Charts take the language of the page from their `i18n` option. */
export const defaultShapeLabels: ChartShapeLabels = /* @__PURE__ */ shapeLabels()

/** Numbers follow the page only inside a locale provider. Without one they stay as they were: in American English. */
export function shapeLocale(options: Pick<ChartOptions, 'locale' | 'i18n'>): string {
  return pageLocale(options.locale, options.i18n) || 'en-US'
}

export function resolveShapeLabels(options: Pick<ChartShapeOptions, 'labels' | 'i18n'>): ChartShapeLabels {
  const labels = shapeLabels(undefined, options.i18n)
  for (const [key, value] of Object.entries(options.labels ?? {})) {
    if (value !== undefined) Object.assign(labels, { [key]: value })
  }
  return labels
}

/** The texts that every shape chart has. A chart with its own summary adds its own texts to them. */
export type ChartShapeCommonLabels = Omit<ChartShapeLabels, 'summary'>

/** Common texts and the texts of one chart in the language of the page, with the labels of the app on top. */
export function ownShapeLabels<Own extends object>(
  options: { labels?: Partial<ChartShapeCommonLabels & Own>; i18n?: I18nContextValue },
  own: (labels?: Partial<Own>, i18n?: I18nContextValue) => Own,
): ChartShapeCommonLabels & Own {
  const labels = { ...resolveShapeLabels({ ...options, labels: undefined }), ...own(undefined, options.i18n) }
  for (const [key, value] of Object.entries(options.labels ?? {})) {
    if (value !== undefined) Object.assign(labels, { [key]: value })
  }
  return labels
}

export function shapeFrame<Summary extends { type: ChartShapeView['type'] }>(
  options: Omit<ZoomableChartOptions, 'labels'>,
  id: string,
  labels: ChartShapeCommonLabels & { summary: (summary: Summary) => string },
  summary: Summary,
  /** Leave it out for a drawing that does not zoom. */
  zoomAxis?: ChartZoomAxis,
  live = false,
) {
  const base = safeId(id)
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
    imageHidden: false,
    explorable: true,
    ...chartControls(options, labels, summary.type, zoomAxis, live),
    liveStatusText: live ? labels.liveStatus : undefined,
  }
}

/** The part of a view that describes its zoom, pause, and export controls. */
export function chartControls<Labels extends ChartControlLabels>(
  options: Pick<ChartOptions, 'label' | 'locale' | 'i18n'> & ChartExportOptions & ChartZoomableOptions,
  labels: Labels,
  fallbackName: string,
  zoomAxis?: ChartZoomAxis,
  live = false,
) {
  return {
    locale: pageLocale(options.locale, options.i18n),
    toolbar: {
      zoomable: options.zoomable === true && zoomAxis !== undefined,
      exportable: options.exportable === true,
      live,
      name: `${options.label}. ${labels.controls}`,
      labels,
    },
    zoomAxis: zoomAxis ?? ('both' as const),
    zoomOptions: options.zoomOptions,
    zoomAnnouncement: (viewport: ChartZoomViewport) => labels.zoomLevel(zoomPercent(viewport)),
    exportFilename: options.exportFilename?.replace(/\.(?:csv|svg|png)$/i, '')
      || sanitizeExportFilename(options.label || fallbackName, 'csv').replace(/\.csv$/, ''),
    exportDone: labels.exportDone,
    exportFailed: labels.exportFailed,
  }
}

export const emptyShapePoint = (valueText: string): ChartShapePoint => emptyPoint(valueText) as ChartShapePoint

// ── State and controls ─────────────────────────────────────

export type ChartExportFormat = 'svg' | 'png' | 'csv'

export interface ChartShapeState {
  index: number
  active: boolean
  width?: number
  zoom: ChartZoomViewport
  paused: boolean
  /** Text of the status region. */
  announcement: string
  /** The announcement reports a failure, so it is also shown on screen. */
  failed: boolean
}

export const initialChartShapeState: ChartShapeState = {
  index: 0,
  active: false,
  zoom: initialZoomViewport,
  paused: false,
  announcement: '',
  failed: false,
}

/** Whether the readout of the current point belongs on screen: a zoomed chart can have moved away from it. */
export function isPointShown(view: ChartShapeView, state: ChartShapeState): boolean {
  return state.active && view.count > 0 && (view.isShown?.(Math.min(state.index, view.lastIndex)) ?? true)
}

export interface ChartToolbarAction {
  /** Value of `data-chart-action`. */
  action: string
  text: string
  /** Accessible name of a button that shows a symbol. */
  label?: string
  /** Set `aria-disabled` and not `disabled`, which would drop the focus of the button that was just pressed. */
  disabled: boolean
}

/** Buttons and readouts above a chart, or `undefined` when it has none. */
export function chartToolbar(view: ChartShapeView, state: ChartShapeState): { name: string; actions: ChartToolbarAction[]; badges: string[] } | undefined {
  const { zoomable, exportable, live, labels, name } = view.toolbar
  if (!zoomable && !exportable && !live) return undefined
  const button = (action: string, text: string, label?: string, disabled = false): ChartToolbarAction => ({ action, text, label, disabled })
  const zoomed = zoomable && isZoomed(state.zoom)
  const largest = view.zoomOptions?.maxScale ?? 16
  // rtl: the plot is always left to right, so the arrows show the direction on screen.
  const actions = [
    ...(live ? [button('toggle-pause', ((view.paused ?? state.paused) ? labels.resume : labels.pause) ?? '')] : []),
    ...(zoomable ? [
      button('zoom-in', '+', labels.zoomIn, Math.max(state.zoom.scaleX, state.zoom.scaleY) >= largest),
      button('zoom-out', '−', labels.zoomOut, !zoomed),
      button('zoom-reset', labels.zoomReset, undefined, !zoomed),
    ] : []),
    ...(zoomed ? [button('pan-left', '←', labels.panLeft), button('pan-right', '→', labels.panRight)] : []),
    ...(zoomed && view.zoomAxis === 'both' ? [button('pan-up', '↑', labels.panUp), button('pan-down', '↓', labels.panDown)] : []),
    ...(exportable ? [button('export-svg', labels.exportSvg), button('export-png', labels.exportPng)] : []),
    ...(exportable && (view.csv || view.table) ? [button('export-csv', labels.exportCsv)] : []),
  ]
  return { name, actions, badges: [...(zoomed ? [`${zoomPercent(state.zoom)}%`] : []), ...(view.liveStatus ? [view.liveStatus] : [])] }
}

/** Language of the exported numbers: the chart's own, or the one of the page around it. */
function exportLocale(view: ChartShapeView, root: Element): string | undefined {
  const language = view.locale || root.closest('[lang]')?.getAttribute('lang') || undefined
  try {
    return language && Intl.getCanonicalLocales(language)[0]
  } catch {
    return undefined
  }
}

// rtl: the plot is always left to right, so arrows move the way they point.
const explorationKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])

export interface ChartShapeControllerCallbacks {
  onStateChange: (state: ChartShapeState) => void
  onPausedChange?: (paused: boolean) => void
  onExport?: (format: ChartExportFormat, filename: string) => void
}

/**
 * DOM controller of every chart with a toolbar: reading values by pointer and keyboard, size, zoom, export, and pause.
 * The adapter owns the state and renders it, and calls `sync()` after it rendered a new view.
 */
export class ChartShapeController {
  private readonly events = new AbortController()
  private readonly plot: HTMLElement
  private state: ChartShapeState
  private stopSize: (() => void) | undefined
  private stopActive: (() => void) | undefined
  private zoomController: ChartZoomController | undefined
  /** The reader uses the keyboard, so zoom keeps the current point in place instead of the center. */
  private reading = false
  /** Name of the live sample that is being read. */
  private sample: string | undefined
  private requestedPause: boolean | undefined

  constructor(
    private readonly root: Element,
    private readonly view: () => ChartShapeView,
    private readonly callbacks: ChartShapeControllerCallbacks,
    /** Pause to continue with, when a chart comes back after it was hidden. */
    paused = false,
  ) {
    const plot = root.querySelector<HTMLElement>('.chart-plot')
    if (!plot) throw new Error('A chart needs a .chart-plot element')
    this.plot = plot
    this.state = { ...initialChartShapeState, paused }

    const listenPlot = <K extends keyof HTMLElementEventMap>(type: K, listener: (event: HTMLElementEventMap[K]) => void) =>
      plot.addEventListener(type, listener, { signal: this.events.signal })

    listenPlot('input', event => {
      // Exploring a chart is not a form edit.
      event.stopPropagation()
      this.read(Number(this.cursor()?.value ?? 0))
    })
    listenPlot('change', event => event.stopPropagation())
    listenPlot('focusin', () => {
      this.reading = true
      this.set({ active: true, index: this.nearestShown(this.state.zoom) })
    })
    listenPlot('focusout', () => this.set({ active: false }))
    listenPlot('keydown', event => {
      const currentView = this.view()
      // These keys belong to the zoom, which has its own listener.
      if (currentView.toolbar.zoomable && !event.altKey && !event.metaKey && !event.ctrlKey && (
        ['+', '=', '-', '_'].includes(event.key)
        || (isZoomed(this.state.zoom) && (event.key === '0' || (event.shiftKey && event.key.startsWith('Arrow'))))
      )) return
      const next = event.altKey || event.metaKey
        ? undefined
        : currentView.move?.(Math.min(this.state.index, currentView.lastIndex), event.key, event.ctrlKey)
      if (next !== undefined) {
        event.preventDefault()
        this.read(next)
        return
      }
      // At either end the value does not change, so a dismissed readout would stay hidden.
      if (explorationKeys.has(event.key)) this.set({ active: true })
    })
    // A press moves the focus to the page, which would hide the readout that it should show.
    listenPlot('mousedown', event => { if (this.focused()) event.preventDefault() })
    listenPlot('pointermove', event => this.explore(event))
    listenPlot('pointerdown', event => this.explore(event))
    listenPlot('pointerleave', event => {
      if (event.pointerType !== 'touch') this.release()
    })

    // Toolbar buttons change, so their clicks are delegated.
    root.addEventListener('click', event => {
      const button = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-chart-action]') : null
      if (button && button.getAttribute('aria-disabled') !== 'true') this.act(button.dataset.chartAction!)
    }, { signal: this.events.signal })

    this.resize(plot.clientWidth)
    this.stopSize = observeElementSize(plot, ({ width }) => this.resize(width))

    this.sync()
  }

  /** Follow the rendered view: whether it zooms, who owns the pause, and where the sample being read has moved. */
  sync() {
    const currentView = this.view()
    this.syncZoom(currentView)

    if (this.requestedPause !== undefined && currentView.paused === this.requestedPause) {
      this.requestedPause = undefined
      this.announce(currentView.liveStatusText?.(currentView.paused, 0) ?? '')
    }

    const { samples } = currentView
    if (samples && this.sample !== undefined && samples[this.state.index] !== this.sample) {
      // Names can repeat, so the closest earlier one wins. A sample that left the window hands over to the oldest.
      const index = Math.max(0, samples.lastIndexOf(this.sample, this.state.index))
      this.sample = samples[index]
      this.set({ index })
      this.reveal(index)
    }
  }

  dispose() {
    this.events.abort()
    this.zoomController?.dispose()
    this.zoomController = undefined
    this.stopSize?.()
    this.stopActive?.()
    this.stopActive = undefined
  }

  private syncZoom(view: ChartShapeView) {
    if (!view.toolbar.zoomable) {
      if (!this.zoomController) return
      this.zoomController.dispose()
      this.zoomController = undefined
      this.set({ zoom: initialZoomViewport })
      return
    }
    const options = {
      ...view.zoomOptions,
      axis: view.zoomAxis === 'both' ? view.zoomOptions?.axis ?? 'both' : view.zoomAxis,
      area: () => this.zoomArea(),
      anchor: () => this.anchor(),
    }
    if (this.zoomController) this.zoomController.setOptions(options)
    else {
      this.zoomController = new ChartZoomController(this.plot, (zoom, source) => {
        const text = this.view().zoomAnnouncement(zoom)
        this.set({ zoom, index: this.nearestShown(zoom), ...(source === 'step' && { announcement: this.fresh(text), failed: false }) })
      }, options)
    }
  }

  private act(action: string) {
    switch (action) {
      case 'zoom-in': this.zoomController?.zoomIn(); break
      case 'zoom-out': this.zoomController?.zoomOut(); break
      case 'zoom-reset': this.zoomController?.reset(); break
      case 'pan-left': this.zoomController?.pan(-1, 0); break
      case 'pan-right': this.zoomController?.pan(1, 0); break
      case 'pan-up': this.zoomController?.pan(0, -1); break
      case 'pan-down': this.zoomController?.pan(0, 1); break
      case 'toggle-pause': this.togglePause(); break
      case 'export-csv': void this.export('csv'); break
      case 'export-svg': void this.export('svg'); break
      case 'export-png': void this.export('png'); break
      default: break
    }
  }

  private togglePause() {
    const view = this.view()
    const paused = !(view.paused ?? this.state.paused)
    if (view.paused === undefined) {
      this.set({ paused })
      this.announce(view.liveStatusText?.(paused, 0) ?? '')
    } else {
      // The owner decides. The change is announced once it is there.
      this.requestedPause = paused
    }
    this.callbacks.onPausedChange?.(paused)
  }

  private async export(format: ChartExportFormat) {
    const view = this.view()
    const filename = `${view.exportFilename}.${format}`
    const done = await this.save(format, filename, view).catch(() => false)
    if (this.events.signal.aborted) return
    this.announce(done ? view.exportDone(format.toUpperCase()) : view.exportFailed, !done)
    if (done) this.callbacks.onExport?.(format, filename)
  }

  private async save(format: ChartExportFormat, filename: string, view: ChartShapeView): Promise<boolean> {
    if (format === 'csv') {
      const data = view.csv ?? view.table
      return data !== undefined
        && downloadChartCsv(data, filename, { locale: exportLocale(view, this.root) }, this.root.ownerDocument).downloaded
    }
    const svg = this.plot.querySelector<SVGSVGElement>('svg.chart-image')
    if (!svg) return false
    const options = { title: view.imageLabel }
    return format === 'svg'
      ? downloadChartSvg(svg, filename, options).downloaded
      : (await downloadChartPng(svg, filename, options)).downloaded
  }

  /** A status region stays silent when its text does not change, for example after a second export. */
  private fresh(text: string) {
    return text && text === this.state.announcement ? `${text}\u00a0` : text
  }

  private announce(text: string, failed = false) {
    this.set({ announcement: this.fresh(text), failed })
  }

  private cursor() {
    return this.plot.querySelector<HTMLInputElement>('.chart-cursor')
  }

  private focused() {
    const cursor = this.cursor()
    return cursor !== null && cursor.ownerDocument.activeElement === cursor
  }

  /** The keyboard went to a point: show it, also when it lies outside the zoomed part. */
  private read(index: number) {
    this.reading = true
    this.goTo(index)
    this.reveal(index)
  }

  private goTo(index: number) {
    this.sample = this.view().samples?.[index]
    this.set({ index, active: true })
  }

  private reveal(index: number) {
    const place = this.view().position?.(index)
    const zoom = this.zoomController
    if (place && zoom && isZoomed(zoom.getViewport())) zoom.setViewport(revealInViewport(zoom.getViewport(), place), 'gesture')
  }

  /** The current point, or the closest one that the zoomed part shows. */
  private nearestShown(zoom: ChartZoomViewport): number {
    const { index } = this.state
    const view = this.view()
    if (!view.toolbar.zoomable || !view.position || view.count === 0 || !isZoomed(zoom)) return index
    const from = view.position(Math.min(index, view.lastIndex))
    if (isInViewport(zoom, from)) return index
    let nearest = index
    let shortest = Infinity
    for (let candidate = 0; candidate < view.count; candidate++) {
      const place = view.position(candidate)
      if (!isInViewport(zoom, place)) continue
      const distance = Math.hypot((place.x - from.x) * zoom.scaleX, (place.y - from.y) * zoom.scaleY)
      if (distance < shortest) { shortest = distance; nearest = candidate }
    }
    if (nearest !== index) this.sample = view.samples?.[nearest]
    return nearest
  }

  /** The point that is being read, as a place in the visible part. */
  private anchor() {
    const view = this.view()
    if (!this.reading || !view.position || view.count === 0) return undefined
    const { x, y } = view.position(Math.min(this.state.index, view.lastIndex))
    const { zoom } = this.state
    return { x: clamp((x - zoom.x) * zoom.scaleX, 0, 1), y: clamp((y - zoom.y) * zoom.scaleY, 0, 1) }
  }

  /** Where the drawing lies on screen and how large one of its units is. */
  private drawing() {
    const box = this.plot.querySelector('.chart-image')?.getBoundingClientRect()
    const { width, height } = this.view()
    const scale = box ? Math.min(box.width / width, box.height / height) : 0
    return box && scale > 0
      ? { left: box.left + (box.width - width * scale) / 2, top: box.top + (box.height - height * scale) / 2, scale }
      : undefined
  }

  private zoomArea() {
    const drawing = this.drawing()
    const area = this.view().zoomArea
    return drawing && area ? {
      left: drawing.left + area.left * drawing.scale,
      top: drawing.top + area.top * drawing.scale,
      width: (area.right - area.left) * drawing.scale,
      height: (area.bottom - area.top) * drawing.scale,
    } : undefined
  }

  private explore(event: PointerEvent) {
    // The pointer can rest on the readout, for example to read it with a magnifier.
    if (event.target instanceof Element && event.target.closest('.chart-tooltip')) return
    if (this.zoomController?.isPinching()) return
    const drawing = this.drawing()
    if (!drawing) return
    this.reading = false
    const index = this.view().indexAt((event.clientX - drawing.left) / drawing.scale, (event.clientY - drawing.top) / drawing.scale)
    if (index === undefined) this.release()
    else if (index !== null) this.goTo(index)
  }

  /** Stop following the pointer, but keep the readout for keyboard focus. */
  private release() {
    if (!this.focused()) this.set({ active: false })
  }

  private resize(measured: number) {
    const width = Math.round(measured)
    if (width > 0) this.set({ width })
  }

  private set(change: Partial<ChartShapeState>) {
    const next: ChartShapeState = { ...this.state, ...change }
    const same = (Object.keys(next) as (keyof ChartShapeState)[]).every(key => next[key] === this.state[key])
    if (same || this.events.signal.aborted) return
    this.state = next
    if (next.active) this.watchDismissal()
    else {
      this.stopActive?.()
      this.stopActive = undefined
    }
    this.callbacks.onStateChange(next)
  }

  /** While values are visible, Escape or a press elsewhere hides them, also when nothing has focus. */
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
