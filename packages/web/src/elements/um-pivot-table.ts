import { PivotTableController } from '@umstack/core'
import type { PivotAggregatorFn, PivotAggregatorName, PivotSort, PivotTableLabels, PivotTableOptions } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/pivot-table'

export type { PivotAggregatorFn, PivotAggregatorName, PivotCellSelection, PivotSort, PivotSortDirection, PivotTableLabels, PivotTableOptions } from '@umstack/core'

function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try { return JSON.parse(raw) as T } catch { return fallback }
}

const AGGREGATORS = new Set<PivotAggregatorName>(['sum', 'count', 'avg', 'min', 'max'])

/** Multidimensional pivot table custom element (`<um-pivot-table>`). Set `selectable-cells` to offer `um-cell-select`. */
export class UmPivotTable extends HTMLElement {
  static observedAttributes = [
    'data', 'rows', 'columns', 'value-field', 'aggregator', 'default-aggregator',
    'show-row-totals', 'show-column-totals', 'show-aggregator-control',
    'locale', 'selectable-cells', 'virtualized', 'row-height', 'max-height', 'label', 'aria-labelledby',
  ]

  private _data: readonly Record<string, unknown>[] = []
  private _rows: readonly string[] = []
  private _columns: readonly string[] | undefined
  private _aggregator: PivotAggregatorName | undefined
  private _sort: PivotSort | null | undefined
  private _defaultSort: PivotSort | null | undefined
  private _expandedKeys: Iterable<string> | undefined
  private _defaultExpandedKeys: Iterable<string> | undefined
  private _customAggregator: PivotAggregatorFn | undefined
  private _formatValue: ((value: number, aggregator: PivotAggregatorName) => string) | undefined
  private _labels: Partial<PivotTableLabels> | undefined
  private stopI18n: (() => void) | undefined
  private root: HTMLElement | undefined
  private controller: PivotTableController | undefined

  get data(): readonly Record<string, unknown>[] { return this._data }
  set data(value: readonly Record<string, unknown>[]) { this._data = Array.isArray(value) ? value : []; this.patch() }
  get rows(): readonly string[] { return this._rows }
  set rows(value: readonly string[]) { this._rows = Array.isArray(value) ? value : []; this.patch() }
  get columns(): readonly string[] | undefined { return this._columns }
  set columns(value: readonly string[] | undefined) { this._columns = value; this.patch() }
  get aggregator(): PivotAggregatorName | undefined { return this._aggregator }
  set aggregator(value: PivotAggregatorName | undefined) { this._aggregator = value; this.patch() }
  get sort(): PivotSort | null | undefined { return this._sort }
  set sort(value: PivotSort | null | undefined) { this._sort = value; this.patch() }
  get defaultSort(): PivotSort | null | undefined { return this._defaultSort }
  set defaultSort(value: PivotSort | null | undefined) { this._defaultSort = value; this.patch() }
  get expandedKeys(): Iterable<string> | undefined { return this._expandedKeys }
  set expandedKeys(value: Iterable<string> | undefined) { this._expandedKeys = value; this.patch() }
  get defaultExpandedKeys(): Iterable<string> | undefined { return this._defaultExpandedKeys }
  set defaultExpandedKeys(value: Iterable<string> | undefined) { this._defaultExpandedKeys = value; this.patch() }
  get customAggregator(): PivotAggregatorFn | undefined { return this._customAggregator }
  set customAggregator(value: PivotAggregatorFn | undefined) { this._customAggregator = value; this.patch() }
  get formatValue() { return this._formatValue }
  set formatValue(value: ((value: number, aggregator: PivotAggregatorName) => string) | undefined) { this._formatValue = value; this.patch() }
  get labels(): Partial<PivotTableLabels> | undefined { return this._labels }
  set labels(value: Partial<PivotTableLabels> | undefined) { this._labels = value; this.patch() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['data', 'rows', 'columns', 'aggregator', 'sort', 'defaultSort', 'expandedKeys', 'defaultExpandedKeys', 'customAggregator', 'formatValue', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = document.createElement('section')
      this.root.className = 'pivot-table'
      this.append(this.root)
      this.controller = new PivotTableController(this.root, () => this.options())
    }
    this.patch()
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback(name: string, old: string | null, value: string | null) {
    if (old === value) return
    if (name === 'data') this._data = parseJson<Record<string, unknown>[]>(value, [])
    else if (name === 'rows') this._rows = parseJson<string[]>(value, [])
    else if (name === 'columns') this._columns = value === null ? undefined : parseJson<string[]>(value, [])
    else if (name === 'aggregator') this._aggregator = value && AGGREGATORS.has(value as PivotAggregatorName) ? value as PivotAggregatorName : undefined
    this.patch()
  }

  private boolAttr(name: string, fallback: boolean): boolean {
    if (!this.hasAttribute(name)) return fallback
    return this.getAttribute(name) !== 'false'
  }

  private numberAttr(name: string): number | undefined {
    const raw = this.getAttribute(name)?.trim()
    if (!raw) return undefined
    const n = Number(raw)
    return Number.isFinite(n) ? n : undefined
  }

  private options(): PivotTableOptions {
    const defAgg = this.getAttribute('default-aggregator')
    return {
      data: this._data,
      rows: this._rows,
      columns: this._columns,
      valueField: this.getAttribute('value-field') ?? undefined,
      aggregator: this._aggregator,
      defaultAggregator: defAgg && AGGREGATORS.has(defAgg as PivotAggregatorName) ? defAgg as PivotAggregatorName : undefined,
      customAggregator: this._customAggregator,
      sort: this._sort,
      defaultSort: this._defaultSort,
      expandedKeys: this._expandedKeys,
      defaultExpandedKeys: this._defaultExpandedKeys,
      showRowTotals: this.boolAttr('show-row-totals', true),
      showColumnTotals: this.boolAttr('show-column-totals', true),
      showAggregatorControl: this.boolAttr('show-aggregator-control', true),
      virtualized: this.hasAttribute('virtualized') ? this.getAttribute('virtualized') !== 'false' : undefined,
      rowHeight: this.numberAttr('row-height'),
      maxHeight: this.numberAttr('max-height'),
      locale: this.getAttribute('locale') || undefined,
      selectableCells: this.hasAttribute('selectable-cells'),
      formatValue: this._formatValue,
      label: this.getAttribute('label') ?? undefined,
      labels: this._labels,
      i18n: getElementI18n(this),
      onAggregatorChange: aggregator => this.emit('um-aggregator-change', { aggregator }),
      onSortChange: sort => this.emit('um-sort-change', { sort }),
      onExpandedChange: keys => this.emit('um-expanded-change', { keys }),
      onCellSelect: cell => this.emit('um-cell-select', cell),
    }
  }

  private emit(type: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }))
  }

  private patch() {
    if (!this.root) return
    for (const [target, source] of [['aria-label', 'label'], ['aria-labelledby', 'aria-labelledby']] as const) {
      const value = this.getAttribute(source)
      if (value === null) this.root.removeAttribute(target)
      else this.root.setAttribute(target, value)
    }
    this.controller?.sync()
  }
}
