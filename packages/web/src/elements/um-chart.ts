import { ChartController, barChartView, donutChartView, initialChartState, lineChartView } from '@umstack/core'
import type {
  ChartKey,
  ChartLabels,
  ChartMark,
  ChartOptions,
  ChartPoint,
  ChartSeries,
  ChartState,
  ChartView,
  DonutChartItem,
} from '@umstack/core'
import { setAttr } from './dom.js'
import '@umstack/core/css/chart'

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

const markPaths = (marks: ChartMark[]) => marks.map(({ kind, color, d, fill: paint }) =>
  svg('path', { class: 'chart-mark', 'data-kind': kind, 'data-color': color, d, fill: paint }))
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
  private readonly toggle = html('summary', { class: 'chart-data-toggle' })
  private readonly tableScroll = html('div', { class: 'chart-data-scroll', role: 'group', tabindex: 0 })
  private readonly data = html('details', { class: 'chart-data' }, this.toggle, this.tableScroll)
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
    this.draw()
    this.controller = new ChartController(this.root, () => this.view!, state => {
      const resized = state.width !== this.state.width
      this.state = state
      if (resized) this.draw()
      else this.showPoint()
    })
  }

  disconnectedCallback() {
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
    return {
      label: this.getAttribute('label') ?? '',
      description: this.getAttribute('description') ?? undefined,
      hideLabel: this.hasAttribute('hide-label'),
      locale: this.getAttribute('locale') ?? undefined,
      labels: this.customLabels,
      formatValue: this.customFormat,
    }
  }

  protected numberAttribute(name: string) {
    const value = this.getAttribute(name)
    return value === null ? undefined : Number(value)
  }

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
    this.drawTable(view)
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

  private drawTable({ table, tableLabel }: ChartView) {
    if (!table) { this.data.remove(); return }
    this.toggle.textContent = tableLabel
    setAttr(this.tableScroll, 'aria-label', table.caption)
    // With the same shape only the text changes, which keeps a reading position and a selection.
    const texts = [table.caption, ...table.columns, ...table.rows.flatMap(({ header, cells }) => [header, ...cells])]
    const cells = [...this.tableScroll.querySelectorAll('caption, th, td')]
    if (cells.length === texts.length && this.tableScroll.querySelectorAll('thead th').length === table.columns.length) {
      cells.forEach((cell, index) => { if (cell.textContent !== texts[index]) cell.textContent = texts[index]! })
    } else this.tableScroll.replaceChildren(html('table', { class: 'chart-table' },
      html('caption', {}, table.caption),
      html('thead', {}, html('tr', {}, ...table.columns.map(column => html('th', { scope: 'col' }, column)))),
      html('tbody', {}, ...table.rows.map(({ header, cells }) =>
        html('tr', {}, html('th', { scope: 'row' }, header), ...cells.map(cell => html('td', {}, cell))))),
    ))
    if (this.data.parentNode !== this.root) this.root!.append(this.data)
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
