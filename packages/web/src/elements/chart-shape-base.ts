import { ChartShapeController, chartToolbar, initialChartShapeState, isPointShown } from '@umstack/core'
import type {
  ChartShapeKey,
  ChartShapeLabels,
  ChartShapeMark,
  ChartShapePoint,
  ChartShapeState,
  ChartShapeView,
  ChartTable,
  ChartZoomOptions,
  ChartZoomViewport,
  LiveChartMemory,
} from '@umstack/core'
import { numberFrom } from './chart-attributes.js'
import { setAttr } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export { colorFrom, parseArray as parseJsonArray, parseRecords as parseJsonRecords } from './chart-attributes.js'

const SVG = 'http://www.w3.org/2000/svg'
let nextChartShapeId = 0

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

const markPaths = (marks: ChartShapeMark[]) => marks.map(({ kind, color, d, fill: paint, level }) =>
  svg('path', { class: 'chart-mark', 'data-kind': kind, 'data-color': color, 'data-level': level, d, fill: paint }))

const keySymbol = (marks: ChartShapeMark[]) =>
  svg('svg', { class: 'chart-key', viewBox: '0 0 16 16', 'aria-hidden': 'true' }, ...markPaths(marks))

class ShapeDataTable {
  private readonly toggle = html('summary', { class: 'chart-data-toggle' })
  private readonly scroll = html('div', { class: 'chart-data-scroll', role: 'group', tabindex: 0 })
  private readonly element = html('details', { class: 'chart-data' }, this.toggle, this.scroll)

  draw(root: HTMLElement, label: string, table: ChartTable | undefined) {
    if (!table) { this.element.remove(); return }
    this.toggle.textContent = label
    setAttr(this.scroll, 'aria-label', table.caption)
    const texts = [table.caption, ...table.columns, ...table.rows.flatMap(({ header, cells }) => [header, ...cells])]
    const cells = [...this.scroll.querySelectorAll('caption, th, td')]
    if (cells.length === texts.length && this.scroll.querySelectorAll('thead th').length === table.columns.length) {
      cells.forEach((cell, index) => { if (cell.textContent !== texts[index]) cell.textContent = texts[index]! })
    } else {
      this.scroll.replaceChildren(html('table', { class: 'chart-table' },
        html('caption', {}, table.caption),
        html('thead', {}, html('tr', {}, ...table.columns.map(column => html('th', { scope: 'col' }, column)))),
        html('tbody', {}, ...table.rows.map(({ header, cells }) =>
          html('tr', {}, html('th', { scope: 'row' }, header), ...cells.map(cell => html('td', {}, cell))))),
      ))
    }
    if (this.element.parentNode !== root) root.append(this.element)
  }
}

export const baseShapeAttributes = ['label', 'description', 'hide-label', 'locale', 'zoomable', 'exportable', 'export-filename']

/** Shared base custom element for charts with zoom, pause, or export controls. */
export abstract class UmChartShapeBase<Labels extends object = ChartShapeLabels> extends HTMLElement {
  private readonly chartId = `wcs-${++nextChartShapeId}`
  private state: ChartShapeState = initialChartShapeState
  private controller: ChartShapeController | undefined
  private view: ChartShapeView | undefined
  private root: HTMLElement | undefined
  private customLabels: Partial<Labels> | undefined
  private customFormat: ((value: number) => string) | undefined
  private customZoomOptions: ChartZoomOptions | undefined
  private queued = false
  private stopI18n: (() => void) | undefined

  private readonly caption = html('figcaption', { class: 'chart-caption' })
  private readonly toolbar = html('div', { class: 'chart-toolbar', role: 'group' })
  private readonly buttons = new Map<string, HTMLButtonElement>()
  private readonly plot = html('div', { class: 'chart-plot', dir: 'ltr' })
  private readonly image = svg('svg', { class: 'chart-image' })
  private readonly behind = svg('g')
  private readonly drawing = svg('g')
  private readonly above = svg('g')
  private readonly axis = svg('g')
  private readonly labelsLayer = svg('g')
  // An empty form owner keeps the control out of submission, reset, and validation.
  private readonly cursor = html('input', { class: 'chart-cursor', type: 'range', form: '', min: 0, step: 1 })
  private readonly statusRegion = html('p', { class: 'chart-live-status', role: 'status' })
  private readonly overlay: Element[] = []
  private readonly data = new ShapeDataTable()
  private meterElement: HTMLMeterElement | undefined
  private legend: HTMLElement | undefined

  protected abstract createView(id: string, width?: number, zoom?: ChartZoomViewport, memory?: LiveChartMemory): ChartShapeView

  /** The reader pressed pause or resume. */
  protected onPausedToggle(_paused: boolean) {}

  get labels() { return this.customLabels }
  set labels(value: Partial<Labels> | undefined) { this.customLabels = value; this.invalidate() }
  get formatValue() { return this.customFormat }
  set formatValue(value: ((value: number) => string) | undefined) { this.customFormat = value; this.invalidate() }
  get zoomOptions() { return this.customZoomOptions }
  set zoomOptions(value: ChartZoomOptions | undefined) { this.customZoomOptions = value; this.invalidate() }

  connectedCallback() {
    if (!this.root) {
      this.image.append(this.behind, this.drawing, this.above, this.axis, this.labelsLayer)
      this.plot.append(this.image, this.cursor)
      this.root = html('figure', { class: 'chart' }, this.caption, this.plot, this.statusRegion)
      this.append(this.root)
    }
    if (this.stopI18n) this.stopI18n()
    this.stopI18n = observeElementI18n(this, () => this.invalidate())
    this.draw()
    this.controller = new ChartShapeController(this.root, () => this.view!, {
      onStateChange: next => {
        const previous = this.state
        this.state = next
        if (next.width !== previous.width || next.zoom !== previous.zoom || next.paused !== previous.paused) this.draw()
        else this.showPoint()
        this.showStatus()
      },
      onPausedChange: paused => {
        this.onPausedToggle(paused)
        this.dispatchEvent(new CustomEvent('um-paused-change', { detail: { paused }, bubbles: true, composed: true }))
      },
      onExport: (format, filename) => {
        this.dispatchEvent(new CustomEvent('um-export', { detail: { format, filename }, bubbles: true, composed: true }))
      },
    })
  }

  disconnectedCallback() {
    if (this.stopI18n) this.stopI18n()
    this.stopI18n = undefined
    this.controller?.dispose()
    this.controller = undefined
    this.state = initialChartShapeState
  }

  attributeChangedCallback() { this.invalidate() }

  protected invalidate() {
    if (this.queued || !this.controller) return
    this.queued = true
    queueMicrotask(() => {
      this.queued = false
      if (this.controller) this.draw()
    })
  }

  protected baseOptions() {
    const i18n = getElementI18n(this)
    return {
      label: this.getAttribute('label') ?? '',
      description: this.getAttribute('description') ?? undefined,
      hideLabel: this.hasAttribute('hide-label'),
      locale: this.getAttribute('locale') ?? i18n.locale,
      i18n,
      zoomable: this.hasAttribute('zoomable'),
      exportable: this.hasAttribute('exportable'),
      exportFilename: this.getAttribute('export-filename') ?? undefined,
      labels: this.customLabels,
      formatValue: this.customFormat,
      zoomOptions: this.customZoomOptions,
    }
  }

  protected numberAttribute(name: string) { return numberFrom(this, name) }

  private draw() {
    const root = this.root!
    const view = this.createView(this.chartId, this.state.width, this.state.zoom, this.view?.memory)
    this.view = view

    root.dataset.type = view.type
    setAttr(root, 'data-zoomable', view.toolbar.zoomable ? '' : null)
    setAttr(root, 'aria-labelledby', view.titleId)
    setAttr(root, 'aria-describedby', view.description ? view.descriptionId : null)

    setAttr(this.caption, 'data-hidden', view.hideLabel ? '' : null)
    this.caption.replaceChildren(
      html('span', { class: 'chart-title', id: view.titleId }, view.label),
      ...(view.description ? [html('span', { class: 'chart-description', id: view.descriptionId }, view.description)] : []),
    )

    this.drawToolbar(view)

    setAttr(this.image, 'role', view.imageHidden ? null : 'img')
    setAttr(this.image, 'aria-label', view.imageHidden ? null : view.imageLabel)
    setAttr(this.image, 'aria-hidden', view.imageHidden ? 'true' : null)
    setAttr(this.image, 'viewBox', view.viewBox)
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
    this.labelsLayer.replaceChildren(...view.shapeLabels.map(({ x, y, text, anchor, role }) => {
      const label = svg('text', { class: 'chart-shape-label', x, y, 'text-anchor': anchor, 'data-role': role })
      label.textContent = text
      return label
    }))

    this.drawMeter(view)

    setAttr(this.cursor, 'max', String(view.lastIndex))
    setAttr(this.cursor, 'tabindex', view.explorable && view.count > 0 ? null : '-1')
    setAttr(this.cursor, 'aria-hidden', view.explorable ? null : 'true')
    setAttr(this.cursor, 'aria-label', view.exploreLabel)

    this.drawLegend(view.legend)
    this.data.draw(root, view.tableLabel, view.table)
    if (this.statusRegion !== root.lastElementChild) root.append(this.statusRegion)
    this.showPoint()
    this.controller?.sync()
  }

  private showStatus() {
    const { announcement, failed } = this.state
    if (this.statusRegion.textContent !== announcement) this.statusRegion.textContent = announcement
    setAttr(this.statusRegion, 'data-failed', failed ? '' : null)
  }

  private drawToolbar(view: ChartShapeView) {
    const toolbar = chartToolbar(view, this.state)
    if (!toolbar) {
      this.toolbar.remove()
      return
    }
    setAttr(this.toolbar, 'aria-label', toolbar.name)
    const elements: Element[] = toolbar.actions.map(({ action, text, label, disabled }) => {
      // The same button every time: a new one would lose the focus of the one that was just pressed.
      let button = this.buttons.get(action)
      if (!button) {
        button = html('button', { type: 'button', class: 'chart-action', 'data-chart-action': action })
        this.buttons.set(action, button)
      }
      if (button.textContent !== text) button.textContent = text
      setAttr(button, 'aria-label', label ?? null)
      setAttr(button, 'aria-disabled', disabled ? 'true' : null)
      return button
    })
    elements.push(...toolbar.badges.map(text => html('span', { class: 'chart-badge' }, text)))
    for (const child of [...this.toolbar.children]) if (!elements.includes(child)) child.remove()
    elements.forEach((element, index) => {
      const current = this.toolbar.children[index]
      if (current !== element) this.toolbar.insertBefore(element, current ?? null)
    })
    if (this.toolbar.parentNode !== this.root) this.caption.after(this.toolbar)
  }

  private drawMeter(view: ChartShapeView) {
    if (!view.meter) {
      this.meterElement?.remove()
      this.meterElement = undefined
      return
    }
    if (!this.meterElement) {
      this.meterElement = html('meter', { class: 'chart-meter-native' })
      this.plot.prepend(this.meterElement)
    }
    this.meterElement.min = view.meter.min
    this.meterElement.max = view.meter.max
    this.meterElement.value = view.meter.value
    setAttr(this.meterElement, 'aria-label', view.meter.label)
    setAttr(this.meterElement, 'aria-valuetext', view.meter.valueText)
    this.meterElement.textContent = view.meter.valueText
  }

  private drawLegend(items: ChartShapeKey[]) {
    this.legend?.remove()
    this.legend = undefined
    if (!items.length) return
    this.legend = html('ul', { class: 'chart-legend', role: 'list' }, ...items.map(({ label, value, marks }) =>
      html('li', { class: 'chart-legend-item' }, keySymbol(marks), html('span', { class: 'chart-legend-label' }, label),
        ...(value === undefined ? [] : [' ', html('span', { class: 'chart-legend-value' }, value)]))))
    this.plot.after(this.legend)
  }

  private showPoint() {
    const view = this.view!
    const point = view.point(this.state.index)
    const active = isPointShown(view, this.state)
    this.cursor.value = String(Math.min(this.state.index, view.lastIndex))
    setAttr(this.cursor, 'aria-valuetext', point.valueText)

    this.behind.replaceChildren(...(active && point.highlight ? [svg('path', { class: 'chart-highlight', d: point.highlight })] : []))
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

  private tooltip({ title, rows, side, left, top }: ChartShapePoint) {
    const tooltip = html('div', { class: 'chart-tooltip', 'data-side': side, 'aria-hidden': 'true' },
      html('span', { class: 'chart-tooltip-title' }, title),
      ...rows.map(({ label, value = '', marks }) => html('span', { class: 'chart-tooltip-row' },
        ...(marks.length ? [keySymbol(marks)] : []),
        html('span', { class: 'chart-tooltip-value' }, value),
        html('span', { class: 'chart-tooltip-label' }, label))))
    // rtl: the plot is always left to right.
    tooltip.style.left = left
    tooltip.style.top = top
    return tooltip
  }
}
