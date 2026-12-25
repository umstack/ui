import {
  ChartController,
  areaChartView,
  barChartView,
  calendarHeatmapView,
  comboChartView,
  donutChartView,
  heatmapView,
  initialChartState,
  lineChartView,
  smallMultiplesView,
  sparklineView,
} from '@umstack/core'
import type {
  AreaChartOptions,
  BarChartLayout,
  BarChartOptions,
  CalendarHeatmapItem,
  CalendarHeatmapOptions,
  ChartAxis,
  ChartColor,
  ChartComparison,
  ChartKey,
  ChartLabels,
  ChartMark,
  ChartMarkedRange,
  ChartOptions,
  ChartPoint,
  ChartSeries,
  ChartState,
  ChartTable,
  ChartTargetLine,
  ChartValue,
  ChartView,
  ComboChartOptions,
  ComboChartSeries,
  DonutChartItem,
  SmallMultiplesOptions,
  SmallMultiplesPanel,
} from '@umstack/core'
import { setAttr } from './dom.js'
import '@umstack/core/css/chart'
import { getElementI18n, observeElementI18n } from './um-locale.js'

const SVG = 'http://www.w3.org/2000/svg'
let nextChartId = 0

type Attributes = Record<string, string | number | undefined>

function fill<T extends Element>(element: T, attributes: Attributes, children: (Node | string)[]): T {
  for (const [name, value] of Object.entries(attributes)) if (value !== undefined) element.setAttribute(name, String(value))
  element.append(...children)
  return element
}
const html = <K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Attributes = {}, ...children: (Node | string)[]) =>
  fill(document.createElement(tag), attributes, children)
const svg = <K extends keyof SVGElementTagNameMap>(tag: K, attributes: Attributes = {}, ...children: Node[]) =>
  fill(document.createElementNS(SVG, tag), attributes, children)

const markPaths = (marks: ChartMark[]) => marks.map(({ kind, color, d, fill: paint, level }) =>
  svg('path', { class: 'chart-mark', 'data-kind': kind, 'data-color': color, 'data-level': level, d, fill: paint }))
const keySymbol = (marks: ChartMark[]) =>
  svg('svg', { class: 'chart-key', viewBox: '0 0 16 16', 'aria-hidden': 'true' }, ...markPaths(marks))

/** Read an attribute holding a JSON value; anything malformed returns undefined. */
function parseJson(raw: string | null): unknown {
  if (raw === null) return undefined
  try {
    return JSON.parse(raw)
  } catch { return undefined }
}

/** Read an attribute holding a JSON array; anything malformed is no data. */
function parseArray(raw: string | null): unknown[] {
  const value = parseJson(raw)
  return Array.isArray(value) ? value : []
}
const parseRecords = (raw: string | null) =>
  parseArray(raw).filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
const toRecords = (list: unknown): Record<string, unknown>[] =>
  Array.isArray(list) ? list.filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null) : []
/** Every entry keeps its place, so that a number such as a year does not shift the names after it. */
const parseCategories = (raw: string | null) => parseArray(raw).map(item => String(item ?? ''))

const color = (value: unknown) => value as ChartSeries['color']
const toSeries = (items: Record<string, unknown>[]): ComboChartSeries[] => items.map(item => ({
  name: String(item.name ?? ''),
  values: Array.isArray(item.values) ? item.values as ChartValue[] : [],
  color: color(item.color),
  ...(item.type === 'line' || item.type === 'bar' ? { type: item.type } : {}),
  ...(item.axis === 'primary' || item.axis === 'secondary' ? { axis: item.axis } : {}),
}))
const parseSeries = (raw: string | null): ComboChartSeries[] => toSeries(parseRecords(raw))
const parseItems = (raw: string | null): DonutChartItem[] => parseRecords(raw).map(item => ({
  label: String(item.label ?? ''),
  value: typeof item.value === 'number' ? item.value : null,
  color: color(item.color),
}))
/** `Number(null)` is 0, which would draw a line that nobody asked for. */
const toNumber = (value: unknown) => (typeof value === 'number' ? value : NaN)
const toTargets = (items: Record<string, unknown>[]): ChartTargetLine[] => items.map(item => ({
  label: String(item.label ?? ''),
  value: toNumber(item.value),
  axis: item.axis === 'secondary' ? 'secondary' : 'primary' as ChartAxis,
  color: color(item.color),
}))
const parseTargets = (raw: string | null): ChartTargetLine[] | undefined => {
  if (raw === null) return undefined
  return toTargets(parseRecords(raw))
}
const toRanges = (items: Record<string, unknown>[]): ChartMarkedRange[] => items.map(item => ({
  label: String(item.label ?? ''),
  from: toNumber(item.from),
  to: toNumber(item.to),
  axis: item.axis === 'secondary' ? 'secondary' : 'primary' as ChartAxis,
  color: color(item.color),
}))
const parseRanges = (raw: string | null): ChartMarkedRange[] | undefined => {
  if (raw === null) return undefined
  return toRanges(parseRecords(raw))
}
const toComparison = (raw: unknown): ChartComparison | undefined => {
  if (typeof raw !== 'object' || raw === null) return undefined
  const record = raw as Record<string, unknown>
  const series = toSeries(toRecords(record.series))
  if (!series.length) return undefined
  return {
    label: typeof record.label === 'string' ? record.label : undefined,
    series,
    categories: Array.isArray(record.categories) ? record.categories.map(item => String(item ?? '')) : undefined,
  }
}
const parseComparison = (raw: string | null): ChartComparison | undefined => toComparison(parseJson(raw))
const parsePanels = (raw: string | null): SmallMultiplesPanel[] => parseRecords(raw).map(item => ({
  key: typeof item.key === 'string' ? item.key : undefined,
  label: String(item.label ?? ''),
  description: typeof item.description === 'string' ? item.description : undefined,
  series: toSeries(toRecords(item.series)),
  targets: item.targets !== undefined ? toTargets(toRecords(item.targets)) : undefined,
  ranges: item.ranges !== undefined ? toRanges(toRecords(item.ranges)) : undefined,
  comparison: toComparison(item.comparison),
}))

const parseValues = (raw: string | null) => parseArray(raw) as ChartValue[]
/** Every row keeps its place, so that a malformed one is a row without data. */
const parseMatrix = (raw: string | null) => parseArray(raw).map(row => (Array.isArray(row) ? row as ChartValue[] : []))
const parseDays = (raw: string | null): CalendarHeatmapItem[] => parseRecords(raw).map(item => ({
  date: String(item.date ?? ''),
  value: item.value as ChartValue,
}))

const numberFrom = (element: Element, name: string) => {
  const value = element.getAttribute(name)
  return value === null ? undefined : Number(value)
}
const colorFrom = (element: Element) => numberFrom(element, 'color') as ChartColor | undefined

/** The disclosure with every value. It stays in place across updates, so its open state survives. */
class DataTable {
  private readonly toggle = html('summary', { class: 'chart-data-toggle' })
  private readonly scroll = html('div', { class: 'chart-data-scroll', role: 'group', tabindex: 0 })
  private readonly element = html('details', { class: 'chart-data' }, this.toggle, this.scroll)

  draw(root: HTMLElement, label: string, table: ChartTable | undefined) {
    if (!table) { this.element.remove(); return }
    this.toggle.textContent = label
    setAttr(this.scroll, 'aria-label', table.caption)
    // With the same shape only the text changes, which keeps a reading position and a selection.
    const texts = [table.caption, ...table.columns, ...table.rows.flatMap(({ header, cells }) => [header, ...cells])]
    const cells = [...this.scroll.querySelectorAll('caption, th, td')]
    if (cells.length === texts.length && this.scroll.querySelectorAll('thead th').length === table.columns.length) {
      cells.forEach((cell, index) => { if (cell.textContent !== texts[index]) cell.textContent = texts[index]! })
    } else this.scroll.replaceChildren(html('table', { class: 'chart-table' },
      html('caption', {}, table.caption),
      html('thead', {}, html('tr', {}, ...table.columns.map(column => html('th', { scope: 'col' }, column)))),
      html('tbody', {}, ...table.rows.map(({ header, cells }) =>
        html('tr', {}, html('th', { scope: 'row' }, header), ...cells.map(cell => html('td', {}, cell))))),
    ))
    if (this.element.parentNode !== root) root.append(this.element)
  }
}

function buildLegend(items: ChartKey[]): HTMLElement {
  return html('ul', { class: 'chart-legend', role: 'list' }, ...items.map(({ label, value, marks }) =>
    html('li', { class: 'chart-legend-item' }, keySymbol(marks), html('span', { class: 'chart-legend-label' }, label),
      ...(value === undefined ? [] : [' ', html('span', { class: 'chart-legend-value' }, value)]))))
}

/** Manages one rendered `.chart` figure and its `ChartController`. Reused by single charts and `UmSmallMultiples`. */
class ChartFigure {
  readonly root: HTMLElement
  private readonly chartId: string
  private state: ChartState = initialChartState
  private controller: ChartController | undefined
  private view: ChartView | undefined
  private createFn: (id: string, width?: number) => ChartView

  private readonly caption = html('figcaption', { class: 'chart-caption' })
  private readonly plot = html('div', { class: 'chart-plot', dir: 'ltr' })
  private readonly image = svg('svg', { class: 'chart-image', role: 'img' })
  private readonly behind = svg('g')
  private readonly drawing = svg('g')
  private readonly above = svg('g')
  private readonly axis = svg('g')
  // An empty form owner keeps the control out of submission, reset, and validation.
  private readonly cursor = html('input', { class: 'chart-cursor', type: 'range', form: '', min: 0, step: 1 })
  private readonly overlay: Element[] = []
  private readonly data = new DataTable()
  private legend: HTMLElement | undefined

  constructor(create: (id: string, width?: number) => ChartView) {
    this.chartId = `wc-${++nextChartId}`
    this.createFn = create
    this.image.append(this.behind, this.drawing, this.above, this.axis)
    this.plot.append(this.image, this.cursor)
    this.root = html('figure', { class: 'chart' }, this.caption, this.plot)
  }

  connect() {
    this.draw()
    this.controller = new ChartController(this.root, () => this.view!, state => {
      const resized = state.width !== this.state.width
      this.state = state
      if (resized) this.draw()
      else this.showPoint()
    })
  }

  disconnect() {
    this.controller?.dispose()
    this.controller = undefined
    this.state = initialChartState
  }

  /** Show another view. A figure that left the page starts anew here, as it does in a new element. */
  update(create: (id: string, width?: number) => ChartView) {
    this.createFn = create
    if (this.controller) this.draw()
    else this.connect()
  }

  draw() {
    const view = this.createFn(this.chartId, this.state.width)
    this.view = view
    this.root.dataset.type = view.type
    setAttr(this.root, 'aria-labelledby', view.titleId)
    setAttr(this.root, 'aria-describedby', view.description ? view.descriptionId : null)

    setAttr(this.caption, 'data-hidden', view.hideLabel ? '' : null)
    this.caption.replaceChildren(
      html('span', { class: 'chart-title', id: view.titleId }, view.label),
      ...(view.description ? [html('span', { class: 'chart-description', id: view.descriptionId }, view.description)] : []),
    )

    setAttr(this.image, 'aria-label', view.imageLabel)
    setAttr(this.image, 'viewBox', `0 0 ${view.width} ${view.height}`)
    setAttr(this.image, 'width', String(view.width))
    setAttr(this.image, 'height', String(view.height))
    this.drawing.replaceChildren(
      ...(view.patterns.length ? [svg('defs', {}, ...view.patterns.map(({ id, size, d }) =>
        svg('pattern', { id, width: size, height: size, patternUnits: 'userSpaceOnUse' }, svg('path', { class: 'chart-texture', d }))))] : []),
      ...view.grid.map(({ d, baseline }) => svg('path', { class: 'chart-grid', 'data-baseline': baseline ? '' : undefined, d })),
      ...markPaths(view.marks),
    )
    this.axis.replaceChildren(...view.axis.map(({ x, y, text, anchor, role }) => {
      const label = svg('text', { class: 'chart-axis', x, y, 'text-anchor': anchor, 'data-role': role })
      label.textContent = text
      return label
    }))

    setAttr(this.cursor, 'max', String(view.lastIndex))
    setAttr(this.cursor, 'tabindex', view.count > 0 ? null : '-1')
    setAttr(this.cursor, 'aria-label', view.exploreLabel)

    this.legend?.remove()
    this.legend = undefined
    if (view.legend.length) {
      this.legend = buildLegend(view.legend)
      this.plot.after(this.legend)
    }
    this.data.draw(this.root, view.tableLabel, view.table)
    this.showPoint()
  }

  private showPoint() {
    const view = this.view!
    const point = view.point(this.state.index)
    const active = this.state.active && view.count > 0
    this.cursor.value = String(Math.min(this.state.index, view.lastIndex))
    setAttr(this.cursor, 'aria-valuetext', point.valueText)

    this.behind.replaceChildren(...(active ? [svg('path', { class: 'chart-highlight', d: point.highlight })] : []))
    this.above.replaceChildren(...(active ? markPaths(point.marks) : []))

    for (const element of this.overlay.splice(0)) element.remove()
    if (view.empty) this.overlay.push(html('p', { class: 'chart-empty' }, view.empty))
    if (view.center && !active) {
      this.overlay.push(html('div', { class: 'chart-center', 'aria-hidden': 'true' },
        html('span', { class: 'chart-center-value' }, view.center.value),
        html('span', { class: 'chart-center-label' }, view.center.label)))
    }
    if (active) this.overlay.push(this.tooltip(point))
    this.plot.append(...this.overlay)
  }

  private tooltip({ title, rows, side, left, top }: ChartPoint) {
    const tooltip = html('div', { class: 'chart-tooltip', 'data-side': side, 'aria-hidden': 'true' },
      html('span', { class: 'chart-tooltip-title' }, title),
      ...rows.map(({ label, value = '', marks }) => html('span', { class: 'chart-tooltip-row' },
        keySymbol(marks), html('span', { class: 'chart-tooltip-value' }, value), html('span', { class: 'chart-tooltip-label' }, label))))
    // rtl: the plot is always left to right.
    tooltip.style.left = left
    tooltip.style.top = top
    return tooltip
  }
}

/**
 * Shared element: static structure is redrawn when options or size change, while the range input
 * and the table disclosure stay in place so focus and the open state survive.
 */
abstract class UmChartBase extends HTMLElement {
  private figure: ChartFigure | undefined
  private customLabels: Partial<ChartLabels> | undefined
  private customFormat: ((value: number) => string) | undefined
  private stopI18n: (() => void) | undefined
  private connected = false
  private queued = false

  protected abstract createView(id: string, width?: number): ChartView

  /** Overrides for the strings a chart adds on its own. */
  get labels() { return this.customLabels }
  set labels(value: Partial<ChartLabels> | undefined) { this.customLabels = value; this.invalidate() }
  get formatValue() { return this.customFormat }
  set formatValue(value: ((value: number) => string) | undefined) { this.customFormat = value; this.invalidate() }

  connectedCallback() {
    if (!this.figure) {
      this.figure = new ChartFigure((id, width) => this.createView(id, width))
      this.append(this.figure.root)
    }
    this.connected = true
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.figure?.draw())
    this.figure.connect()
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.connected = false
    this.figure?.disconnect()
  }

  attributeChangedCallback() { this.invalidate() }

  /** Redraw once after a group of attribute and property changes. */
  protected invalidate() {
    if (this.queued || !this.connected) return
    this.queued = true
    queueMicrotask(() => {
      this.queued = false
      if (this.connected) this.figure?.draw()
    })
  }

  protected baseOptions(): ChartOptions {
    const i18n = getElementI18n(this)
    return {
      label: this.getAttribute('label') ?? '',
      description: this.getAttribute('description') ?? undefined,
      hideLabel: this.hasAttribute('hide-label'),
      locale: this.getAttribute('locale') ?? i18n.locale,
      labels: this.customLabels,
      i18n,
      formatValue: this.customFormat,
    }
  }

  protected numberAttribute(name: string) { return numberFrom(this, name) }
}

const baseAttributes = ['label', 'description', 'hide-label', 'locale']
const cartesianAttributes = [
  ...baseAttributes, 'categories', 'series', 'height', 'zero-baseline',
  'min', 'max', 'targets', 'ranges', 'comparison', 'hide-legend',
]

abstract class UmCartesianChart extends UmChartBase {
  static observedAttributes = [...cartesianAttributes, 'layout', 'stacked']

  private categoryList: readonly string[] | undefined
  private seriesList: readonly ComboChartSeries[] | undefined
  private targetList: readonly ChartTargetLine[] | undefined
  private rangeList: readonly ChartMarkedRange[] | undefined
  private comparisonValue: ChartComparison | undefined

  /** Properties take precedence over the JSON attributes; `undefined` returns to the attribute. */
  get categories(): readonly string[] { return this.categoryList ?? parseCategories(this.getAttribute('categories')) }
  set categories(value: readonly string[] | undefined) { this.categoryList = value; this.invalidate() }
  get series(): readonly ComboChartSeries[] { return this.seriesList ?? parseSeries(this.getAttribute('series')) }
  set series(value: readonly ComboChartSeries[] | undefined) { this.seriesList = value; this.invalidate() }
  get targets(): readonly ChartTargetLine[] | undefined { return this.targetList ?? parseTargets(this.getAttribute('targets')) }
  set targets(value: readonly ChartTargetLine[] | undefined) { this.targetList = value; this.invalidate() }
  get ranges(): readonly ChartMarkedRange[] | undefined { return this.rangeList ?? parseRanges(this.getAttribute('ranges')) }
  set ranges(value: readonly ChartMarkedRange[] | undefined) { this.rangeList = value; this.invalidate() }
  get comparison(): ChartComparison | undefined { return this.comparisonValue ?? parseComparison(this.getAttribute('comparison')) }
  set comparison(value: ChartComparison | undefined) { this.comparisonValue = value; this.invalidate() }

  protected cartesianOptions() {
    return {
      ...this.baseOptions(),
      categories: this.categories,
      series: this.series,
      height: this.numberAttribute('height'),
      min: this.numberAttribute('min'),
      max: this.numberAttribute('max'),
      targets: this.targets,
      ranges: this.ranges,
      comparison: this.comparison,
      hideLegend: this.hasAttribute('hide-legend'),
    }
  }
}

/** Lines over ordered categories. */
export class UmLineChart extends UmCartesianChart {
  protected override createView(id: string, width?: number) {
    return lineChartView({ ...this.cartesianOptions(), zeroBaseline: this.getAttribute('zero-baseline') !== 'false' }, id, width)
  }
}

/** Grouped, stacked, or 100%-stacked columns that compare series per category. */
export class UmBarChart extends UmCartesianChart {
  protected override createView(id: string, width?: number) {
    const raw = this.getAttribute('layout')
    const layout: BarChartLayout | undefined = raw === 'stacked' || raw === 'percent' || raw === 'grouped' ? raw : undefined
    return barChartView({ ...this.cartesianOptions(), layout } as BarChartOptions, id, width)
  }
}

/** Single or stacked areas over ordered categories. */
export class UmAreaChart extends UmCartesianChart {
  protected override createView(id: string, width?: number) {
    return areaChartView({
      ...this.cartesianOptions(),
      stacked: this.hasAttribute('stacked'),
      zeroBaseline: this.getAttribute('zero-baseline') !== 'false',
    } as AreaChartOptions, id, width)
  }
}

/** Bars and lines in one chart, with one axis by default and an optional clearly labelled second axis. */
export class UmComboChart extends UmCartesianChart {
  static override observedAttributes = [
    ...cartesianAttributes,
    'bar-layout', 'primary-axis-label', 'secondary-axis-label',
    'secondary-zero-baseline', 'secondary-min', 'secondary-max',
  ]

  private customSecondaryFormat: ((value: number) => string) | undefined

  get formatSecondaryValue() { return this.customSecondaryFormat }
  set formatSecondaryValue(value: ((value: number) => string) | undefined) { this.customSecondaryFormat = value; this.invalidate() }

  protected override createView(id: string, width?: number) {
    const barLayout = this.getAttribute('bar-layout') === 'stacked' ? 'stacked' : 'grouped'
    return comboChartView({
      ...this.cartesianOptions(),
      barLayout,
      zeroBaseline: this.getAttribute('zero-baseline') !== 'false',
      secondaryZeroBaseline: this.getAttribute('secondary-zero-baseline') !== 'false',
      primaryAxisLabel: this.getAttribute('primary-axis-label') ?? undefined,
      secondaryAxisLabel: this.getAttribute('secondary-axis-label') ?? undefined,
      formatSecondaryValue: this.customSecondaryFormat,
      secondaryMin: this.numberAttribute('secondary-min'),
      secondaryMax: this.numberAttribute('secondary-max'),
    } as ComboChartOptions, id, width)
  }
}

/** Several small charts sharing one value scale. */
export class UmSmallMultiples extends HTMLElement {
  static observedAttributes = [
    ...baseAttributes, 'type', 'categories', 'panels', 'layout', 'stacked',
    'zero-baseline', 'height', 'min-panel-width', 'min', 'max', 'targets', 'ranges',
  ]

  private readonly groupId = `wc-multi-${++nextChartId}`
  private categoryList: readonly string[] | undefined
  private panelList: readonly SmallMultiplesPanel[] | undefined
  private targetList: readonly ChartTargetLine[] | undefined
  private rangeList: readonly ChartMarkedRange[] | undefined
  private customLabels: Partial<ChartLabels> | undefined
  private customFormat: ((value: number) => string) | undefined
  private stopI18n: (() => void) | undefined
  private connected = false
  private queued = false

  private readonly section = html('section', { class: 'chart-multiples' })
  private readonly header = html('div', { class: 'chart-caption' })
  private readonly grid = html('div', { class: 'chart-multiples-grid' })
  private defs: SVGSVGElement | undefined
  private legend: HTMLElement | undefined
  private emptyEl: HTMLElement | undefined
  private readonly mounted = new Map<string, ChartFigure>()

  get categories(): readonly string[] { return this.categoryList ?? parseCategories(this.getAttribute('categories')) }
  set categories(value: readonly string[] | undefined) { this.categoryList = value; this.invalidate() }
  get panels(): readonly SmallMultiplesPanel[] { return this.panelList ?? parsePanels(this.getAttribute('panels')) }
  set panels(value: readonly SmallMultiplesPanel[] | undefined) { this.panelList = value; this.invalidate() }
  get targets(): readonly ChartTargetLine[] | undefined { return this.targetList ?? parseTargets(this.getAttribute('targets')) }
  set targets(value: readonly ChartTargetLine[] | undefined) { this.targetList = value; this.invalidate() }
  get ranges(): readonly ChartMarkedRange[] | undefined { return this.rangeList ?? parseRanges(this.getAttribute('ranges')) }
  set ranges(value: readonly ChartMarkedRange[] | undefined) { this.rangeList = value; this.invalidate() }
  get labels() { return this.customLabels }
  set labels(value: Partial<ChartLabels> | undefined) { this.customLabels = value; this.invalidate() }
  get formatValue() { return this.customFormat }
  set formatValue(value: ((value: number) => string) | undefined) { this.customFormat = value; this.invalidate() }

  connectedCallback() {
    if (this.section.parentNode !== this) {
      this.section.append(this.header, this.grid)
      this.append(this.section)
    }
    this.connected = true
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.draw())
    this.draw()
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.connected = false
    for (const panel of this.mounted.values()) panel.disconnect()
  }

  attributeChangedCallback() { this.invalidate() }

  private invalidate() {
    if (this.queued || !this.connected) return
    this.queued = true
    queueMicrotask(() => {
      this.queued = false
      if (this.connected) this.draw()
    })
  }

  private draw() {
    const i18n = getElementI18n(this)
    const rawType = this.getAttribute('type')
    const rawLayout = this.getAttribute('layout')
    const options: SmallMultiplesOptions = {
      label: this.getAttribute('label') ?? '',
      description: this.getAttribute('description') ?? undefined,
      hideLabel: this.hasAttribute('hide-label'),
      locale: this.getAttribute('locale') ?? i18n.locale,
      i18n,
      labels: this.customLabels,
      formatValue: this.customFormat,
      type: rawType === 'bar' || rawType === 'area' ? rawType : 'line',
      categories: this.categories,
      panels: this.panels,
      layout: rawLayout === 'stacked' || rawLayout === 'percent' || rawLayout === 'grouped' ? rawLayout : undefined,
      stacked: this.hasAttribute('stacked'),
      zeroBaseline: this.getAttribute('zero-baseline') !== 'false',
      height: numberFrom(this, 'height'),
      minPanelWidth: numberFrom(this, 'min-panel-width'),
      min: numberFrom(this, 'min'),
      max: numberFrom(this, 'max'),
      targets: this.targets,
      ranges: this.ranges,
    }
    const view = smallMultiplesView(options, this.groupId)

    setAttr(this.section, 'aria-labelledby', view.titleId)
    setAttr(this.section, 'aria-describedby', view.description ? view.descriptionId : null)
    setAttr(this.header, 'data-hidden', view.hideLabel ? '' : null)
    this.header.replaceChildren(
      html('span', { class: 'chart-title', id: view.titleId }, view.label),
      ...(view.description ? [html('span', { class: 'chart-description', id: view.descriptionId }, view.description)] : []),
    )

    this.defs?.remove()
    this.defs = undefined
    if (view.patterns.length) {
      this.defs = svg('svg', { class: 'chart-defs', 'aria-hidden': 'true' },
        svg('defs', {}, ...view.patterns.map(({ id, size, d }) =>
          svg('pattern', { id, width: size, height: size, patternUnits: 'userSpaceOnUse' }, svg('path', { class: 'chart-texture', d })))))
      this.header.after(this.defs)
    }

    this.legend?.remove()
    this.legend = undefined
    if (view.legend.length) {
      this.legend = buildLegend(view.legend)
      ;(this.defs ?? this.header).after(this.legend)
    }

    this.emptyEl?.remove()
    this.emptyEl = undefined
    if (view.empty) {
      for (const panel of this.mounted.values()) { panel.disconnect(); panel.root.remove() }
      this.mounted.clear()
      this.grid.remove()
      this.emptyEl = html('p', { class: 'chart-multiples-empty' }, view.empty)
      this.section.append(this.emptyEl)
      return
    }

    this.grid.style.setProperty('--chart-panel-min', `${view.minPanelWidth}px`)
    if (this.grid.parentNode !== this.section) this.section.append(this.grid)

    const nextKeys = new Set(view.panels.map(panel => panel.key))
    for (const [key, figure] of this.mounted) {
      if (!nextKeys.has(key)) {
        figure.disconnect()
        figure.root.remove()
        this.mounted.delete(key)
      }
    }

    // Moving a chart in the page drops its focus, so only a panel in another place is inserted again.
    let place = this.grid.firstElementChild
    for (const panel of view.panels) {
      const figure = this.mounted.get(panel.key) ?? new ChartFigure(panel.create)
      this.mounted.set(panel.key, figure)
      if (figure.root === place) place = place.nextElementSibling
      else this.grid.insertBefore(figure.root, place)
      figure.update(panel.create)
    }
  }
}

/** Shares of a total. */
export class UmDonutChart extends UmChartBase {
  static observedAttributes = [...baseAttributes, 'items', 'size', 'hide-total']

  private itemList: readonly DonutChartItem[] | undefined

  /** The property takes precedence over the JSON attribute; `undefined` returns to the attribute. */
  get items(): readonly DonutChartItem[] { return this.itemList ?? parseItems(this.getAttribute('items')) }
  set items(value: readonly DonutChartItem[] | undefined) { this.itemList = value; this.invalidate() }

  protected override createView(id: string) {
    return donutChartView({
      ...this.baseOptions(), items: this.items, size: this.numberAttribute('size'), hideTotal: this.hasAttribute('hide-total'),
    }, id)
  }
}

const heatmapAttributes = [...baseAttributes, 'color', 'min', 'max', 'row-height']

abstract class UmHeatmapBase extends UmChartBase {
  protected scaleOptions() {
    return {
      ...this.baseOptions(),
      color: colorFrom(this),
      min: this.numberAttribute('min'),
      max: this.numberAttribute('max'),
      rowHeight: this.numberAttribute('row-height'),
    }
  }
}

/** Rows by columns colored by value, such as weekdays by hours. */
export class UmHeatmap extends UmHeatmapBase {
  static observedAttributes = [...heatmapAttributes, 'rows', 'columns', 'values']

  private rowList: readonly string[] | undefined
  private columnList: readonly string[] | undefined
  private matrix: readonly (readonly ChartValue[])[] | undefined

  /** Properties take precedence over the JSON attributes; `undefined` returns to the attribute. */
  get rows(): readonly string[] { return this.rowList ?? parseCategories(this.getAttribute('rows')) }
  set rows(value: readonly string[] | undefined) { this.rowList = value; this.invalidate() }
  get columns(): readonly string[] { return this.columnList ?? parseCategories(this.getAttribute('columns')) }
  set columns(value: readonly string[] | undefined) { this.columnList = value; this.invalidate() }
  get values(): readonly (readonly ChartValue[])[] { return this.matrix ?? parseMatrix(this.getAttribute('values')) }
  set values(value: readonly (readonly ChartValue[])[] | undefined) { this.matrix = value; this.invalidate() }

  protected override createView(id: string, width?: number) {
    return heatmapView({ ...this.scaleOptions(), rows: this.rows, columns: this.columns, values: this.values }, id, width)
  }
}

/** Days of a year or another period colored by value. */
export class UmCalendarHeatmap extends UmHeatmapBase {
  static observedAttributes = [...heatmapAttributes, 'items', 'year', 'start', 'end', 'first-day-of-week']

  private itemList: readonly CalendarHeatmapItem[] | undefined

  /** The property takes precedence over the JSON attribute; `undefined` returns to the attribute. */
  get items(): readonly CalendarHeatmapItem[] { return this.itemList ?? parseDays(this.getAttribute('items')) }
  set items(value: readonly CalendarHeatmapItem[] | undefined) { this.itemList = value; this.invalidate() }

  protected override createView(id: string, width?: number) {
    return calendarHeatmapView({
      ...this.scaleOptions(),
      items: this.items,
      year: this.numberAttribute('year'),
      start: this.getAttribute('start') ?? undefined,
      end: this.getAttribute('end') ?? undefined,
      firstDayOfWeek: (this.getAttribute('first-day-of-week') ?? undefined) as CalendarHeatmapOptions['firstDayOfWeek'],
    }, id, width)
  }
}

/** Word-sized trend for a table cell or card. */
export class UmSparkline extends HTMLElement {
  static observedAttributes = ['label', 'values', 'categories', 'variant', 'color', 'min', 'max', 'data-table', 'locale']

  private valueList: readonly ChartValue[] | undefined
  private categoryList: readonly string[] | undefined
  private customLabels: Partial<ChartLabels> | undefined
  private customFormat: ((value: number) => string) | undefined
  private stopI18n: (() => void) | undefined
  private queued = false
  private readonly image = svg('svg', { class: 'sparkline-image', role: 'img', preserveAspectRatio: 'none' })
  private readonly empty = html('span', { class: 'sparkline-empty', 'aria-hidden': 'true' })
  private readonly root = html('div', { class: 'sparkline' }, this.image)
  private readonly data = new DataTable()

  /** Properties take precedence over the JSON attributes; `undefined` returns to the attribute. */
  get values(): readonly ChartValue[] { return this.valueList ?? parseValues(this.getAttribute('values')) }
  set values(value: readonly ChartValue[] | undefined) { this.valueList = value; this.invalidate() }
  get categories(): readonly string[] { return this.categoryList ?? parseCategories(this.getAttribute('categories')) }
  set categories(value: readonly string[] | undefined) { this.categoryList = value; this.invalidate() }
  get labels() { return this.customLabels }
  set labels(value: Partial<ChartLabels> | undefined) { this.customLabels = value; this.invalidate() }
  get formatValue() { return this.customFormat }
  set formatValue(value: ((value: number) => string) | undefined) { this.customFormat = value; this.invalidate() }

  connectedCallback() {
    if (this.root.parentNode !== this) this.append(this.root)
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.draw())
    this.draw()
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
  }

  attributeChangedCallback() { this.invalidate() }

  /** Redraw once after a group of attribute and property changes. */
  private invalidate() {
    if (this.queued || !this.isConnected) return
    this.queued = true
    queueMicrotask(() => {
      this.queued = false
      if (this.isConnected) this.draw()
    })
  }

  private draw() {
    const i18n = getElementI18n(this)
    const view = sparklineView({
      label: this.getAttribute('label') ?? '',
      values: this.values,
      categories: this.categories,
      variant: this.getAttribute('variant') === 'bar' ? 'bar' : 'line',
      color: colorFrom(this),
      min: numberFrom(this, 'min'),
      max: numberFrom(this, 'max'),
      dataTable: this.hasAttribute('data-table'),
      locale: this.getAttribute('locale') ?? i18n.locale,
      labels: this.customLabels,
      i18n,
      formatValue: this.customFormat,
    })
    setAttr(this.image, 'aria-label', view.imageLabel)
    setAttr(this.image, 'viewBox', view.viewBox)
    this.image.replaceChildren(...markPaths(view.marks))
    this.empty.textContent = view.empty ?? ''
    if (view.empty) this.image.after(this.empty)
    else this.empty.remove()
    this.data.draw(this.root, view.tableLabel, view.table)
  }
}
