import { ChartController, barChartView, calendarHeatmapView, donutChartView, heatmapView, initialChartState, lineChartView, sparklineView } from '@umstack/core'
import type {
  CalendarHeatmapItem,
  CalendarHeatmapOptions,
  ChartColor,
  ChartKey,
  ChartLabels,
  ChartMark,
  ChartOptions,
  ChartPoint,
  ChartSeries,
  ChartState,
  ChartTable,
  ChartValue,
  ChartView,
  DonutChartItem,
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

/** Read an attribute holding a JSON array; anything malformed is no data. */
function parseArray(raw: string | null): unknown[] {
  if (raw === null) return []
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value) ? value : []
  } catch { return [] }
}
const parseRecords = (raw: string | null) =>
  parseArray(raw).filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
/** Every entry keeps its place, so that a number such as a year does not shift the names after it. */
const parseCategories = (raw: string | null) => parseArray(raw).map(item => String(item ?? ''))

const color = (value: unknown) => value as ChartSeries['color']
const parseSeries = (raw: string | null): ChartSeries[] => parseRecords(raw).map(item => ({
  name: String(item.name ?? ''),
  values: Array.isArray(item.values) ? item.values : [],
  color: color(item.color),
}))
const parseItems = (raw: string | null): DonutChartItem[] => parseRecords(raw).map(item => ({
  label: String(item.label ?? ''),
  value: typeof item.value === 'number' ? item.value : null,
  color: color(item.color),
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

/**
 * Shared element: static structure is redrawn when options or size change, while the range input
 * and the table disclosure stay in place so focus and the open state survive.
 */
abstract class UmChartBase extends HTMLElement {
  private readonly chartId = `wc-${++nextChartId}`
  private state: ChartState = initialChartState
  private controller: ChartController | undefined
  private view: ChartView | undefined
  private root: HTMLElement | undefined
  private customLabels: Partial<ChartLabels> | undefined
  private customFormat: ((value: number) => string) | undefined
  private stopI18n: (() => void) | undefined
  private queued = false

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

  protected abstract createView(id: string, width?: number): ChartView

  /** Overrides for the strings a chart adds on its own. */
  get labels() { return this.customLabels }
  set labels(value: Partial<ChartLabels> | undefined) { this.customLabels = value; this.invalidate() }
  get formatValue() { return this.customFormat }
  set formatValue(value: ((value: number) => string) | undefined) { this.customFormat = value; this.invalidate() }

  connectedCallback() {
    if (!this.root) {
      this.image.append(this.behind, this.drawing, this.above, this.axis)
      this.plot.append(this.image, this.cursor)
      this.root = html('figure', { class: 'chart' }, this.caption, this.plot)
      this.append(this.root)
    }
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.draw())
    this.draw()
    this.controller = new ChartController(this.root, () => this.view!, state => {
      const resized = state.width !== this.state.width
      this.state = state
      if (resized) this.draw()
      else this.showPoint()
    })
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.dispose()
    this.controller = undefined
    // A reconnected chart starts with a new controller and measurement.
    this.state = initialChartState
  }

  attributeChangedCallback() { this.invalidate() }

  /** Redraw once after a group of attribute and property changes. */
  protected invalidate() {
    if (this.queued || !this.controller) return
    this.queued = true
    queueMicrotask(() => {
      this.queued = false
      if (this.controller) this.draw()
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

  private draw() {
    const root = this.root!
    const view = this.createView(this.chartId, this.state.width)
    this.view = view
    root.dataset.type = view.type
    setAttr(root, 'aria-labelledby', view.titleId)
    setAttr(root, 'aria-describedby', view.description ? view.descriptionId : null)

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
    this.axis.replaceChildren(...view.axis.map(({ x, y, text, anchor }) => {
      const label = svg('text', { class: 'chart-axis', x, y, 'text-anchor': anchor })
      label.textContent = text
      return label
    }))

    setAttr(this.cursor, 'max', String(view.lastIndex))
    setAttr(this.cursor, 'tabindex', view.count > 0 ? null : '-1')
    setAttr(this.cursor, 'aria-label', view.exploreLabel)

    this.drawLegend(view.legend)
    this.data.draw(root, view.tableLabel, view.table)
    this.showPoint()
  }

  private drawLegend(items: ChartKey[]) {
    this.legend?.remove()
    this.legend = undefined
    if (!items.length) return
    this.legend = html('ul', { class: 'chart-legend', role: 'list' }, ...items.map(({ label, value, marks }) =>
      html('li', { class: 'chart-legend-item' }, keySymbol(marks), html('span', { class: 'chart-legend-label' }, label),
        ...(value === undefined ? [] : [' ', html('span', { class: 'chart-legend-value' }, value)]))))
    this.plot.after(this.legend)
  }

  /** Update what depends on the explored point only. */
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

const baseAttributes = ['label', 'description', 'hide-label', 'locale']

abstract class UmCartesianChart extends UmChartBase {
  static observedAttributes = [...baseAttributes, 'categories', 'series', 'height', 'zero-baseline']

  private categoryList: readonly string[] | undefined
  private seriesList: readonly ChartSeries[] | undefined

  /** Properties take precedence over the JSON attributes; `undefined` returns to the attribute. */
  get categories(): readonly string[] { return this.categoryList ?? parseCategories(this.getAttribute('categories')) }
  set categories(value: readonly string[] | undefined) { this.categoryList = value; this.invalidate() }
  get series(): readonly ChartSeries[] { return this.seriesList ?? parseSeries(this.getAttribute('series')) }
  set series(value: readonly ChartSeries[] | undefined) { this.seriesList = value; this.invalidate() }

  protected cartesianOptions() {
    return { ...this.baseOptions(), categories: this.categories, series: this.series, height: this.numberAttribute('height') }
  }
}

/** Lines over ordered categories. */
export class UmLineChart extends UmCartesianChart {
  protected override createView(id: string, width?: number) {
    return lineChartView({ ...this.cartesianOptions(), zeroBaseline: this.getAttribute('zero-baseline') !== 'false' }, id, width)
  }
}

/** Grouped columns that compare series per category. */
export class UmBarChart extends UmCartesianChart {
  protected override createView(id: string, width?: number) { return barChartView(this.cartesianOptions(), id, width) }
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
