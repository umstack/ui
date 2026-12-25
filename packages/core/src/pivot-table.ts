import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { view } from './element-view.js'
import type { ViewContent, ViewElement } from './element-view.js'
import { eventElement, ViewController } from './element-view-controller.js'

export type PivotAggregatorName = 'sum' | 'count' | 'avg' | 'min' | 'max'
export type PivotAggregatorFn = (values: readonly number[], rows: readonly Record<string, unknown>[]) => number
export type PivotSortDirection = 'asc' | 'desc'

export interface PivotSort {
  /** `'__row__'` for row labels, `'__total__'` for row totals, or a column key. */
  key: string
  direction: PivotSortDirection
}

export interface PivotCellSelection {
  rowKey: string
  rowPath: string[]
  columnKey: string
  /** Null when the records of the cell hold no number to work with. */
  value: number | null
  count: number
}

export interface PivotTableLabels {
  table: string
  rowsHeader: string
  valueHeader: string
  total: string
  grandTotal: string
  empty: string
  aggregatorLabel: string
  aggregators: Record<PivotAggregatorName, string>
  expandRow: (label: string) => string
  collapseRow: (label: string) => string
  sortedAnnouncement: (column: string, direction: PivotSortDirection) => string
  aggregatorAnnouncement: (aggregator: string) => string
  /** Spoken for a cell without a value, which shows a dash. */
  noValue: string
  /** Accessible name of a cell that can be pressed. */
  cell: (row: string, column: string, value: string) => string
  summary: (rows: number, records: number) => string
}

export interface PivotTableOptions {
  data: readonly Record<string, unknown>[]
  rows: readonly string[]
  columns?: readonly string[]
  valueField?: string
  aggregator?: PivotAggregatorName
  defaultAggregator?: PivotAggregatorName
  customAggregator?: PivotAggregatorFn
  sort?: PivotSort | null
  defaultSort?: PivotSort | null
  expandedKeys?: Iterable<string>
  defaultExpandedKeys?: Iterable<string>
  showRowTotals?: boolean
  showColumnTotals?: boolean
  showAggregatorControl?: boolean
  /** Defaults to true when flattened visible rows exceed 100. */
  virtualized?: boolean
  /** Fixed row height in pixels when virtualized. Rows then hold one line of text. Defaults to 36 (min 24). */
  rowHeight?: number
  /** Scroll viewport max height in pixels when virtualized. Defaults to 420. */
  maxHeight?: number
  /** Locale of numbers and of the alphabetical order. Defaults to `en-US` on both server and client, so hydration matches. */
  locale?: string
  formatValue?: (value: number, aggregator: PivotAggregatorName) => string
  /** Makes every cell with records a button for `onCellSelect`. Defaults to true when there is an `onCellSelect` callback. */
  selectableCells?: boolean
  label?: string
  labels?: Partial<PivotTableLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
  onAggregatorChange?: (aggregator: PivotAggregatorName) => void
  onSortChange?: (sort: PivotSort | null) => void
  onExpandedChange?: (keys: string[]) => void
  onCellSelect?: (cell: PivotCellSelection) => void
}

export interface PivotValue {
  /** Null when the records hold no number to work with. A count is never null. */
  value: number | null
  count: number
}

export interface PivotRowNode {
  key: string
  label: string
  path: string[]
  depth: number
  cells: Map<string, PivotValue>
  total: number | null
  totalCount: number
  children: PivotRowNode[]
}

export interface PivotModel {
  columnKeys: string[]
  roots: PivotRowNode[]
  columnTotals: Map<string, PivotValue>
  grandTotal: number | null
  grandCount: number
  recordCount: number
}

export interface PivotWindow {
  start: number
  end: number
  topSpacer: number
  bottomSpacer: number
}

const ROW_SORT_KEY = '__row__'
const TOTAL_SORT_KEY = '__total__'
const SINGLE_VALUE_COL = '__value__'
const PATH_SEP = '\u001f'
const NO_VALUE = '—'

const pivotTableLabels = /* @__PURE__ */ labelTable<PivotTableLabels>(({ t }) => ({
  table: t('pivotTable.table', 'Pivot table'),
  rowsHeader: t('pivotTable.rowsHeader', 'Group'),
  valueHeader: t('pivotTable.valueHeader', 'Value'),
  total: t('pivotTable.total', 'Total'),
  grandTotal: t('pivotTable.grandTotal', 'Grand total'),
  empty: t('pivotTable.empty', 'No data to summarize'),
  aggregatorLabel: t('pivotTable.aggregatorLabel', 'Aggregation'),
  aggregators: {
    sum: t('pivotTable.aggregatorSum', 'Sum'),
    count: t('pivotTable.aggregatorCount', 'Count'),
    avg: t('pivotTable.aggregatorAvg', 'Average'),
    min: t('pivotTable.aggregatorMin', 'Min'),
    max: t('pivotTable.aggregatorMax', 'Max'),
  },
  expandRow: label => t('pivotTable.expandRow', 'Expand {label}', { label }),
  collapseRow: label => t('pivotTable.collapseRow', 'Collapse {label}', { label }),
  sortedAnnouncement: (column, direction) => (direction === 'asc'
    ? t('pivotTable.sortedAscending', 'Sorted by {column}, ascending', { column })
    : t('pivotTable.sortedDescending', 'Sorted by {column}, descending', { column })),
  aggregatorAnnouncement: aggregator => t('pivotTable.aggregatorAnnouncement', 'Aggregation changed to {aggregator}', { aggregator }),
  noValue: t('pivotTable.noValue', 'No value'),
  cell: (row, column, value) => t('pivotTable.cell', '{row}, {column}: {value}', { row, column, value }),
  summary: (rows, count) => t('pivotTable.fromRecords', { one: '{groups} from {count} record', other: '{groups} from {count} records' }, { groups: t('pivotTable.groups', { one: '{count} group', other: '{count} groups' }, { count: rows }), count }),
}))

interface Bucket {
  sum: number
  count: number
  numericCount: number
  min: number
  max: number
  values?: number[]
  records?: Record<string, unknown>[]
}

function createBucket(collectRaw: boolean): Bucket {
  return {
    sum: 0,
    count: 0,
    numericCount: 0,
    min: Infinity,
    max: -Infinity,
    values: collectRaw ? [] : undefined,
    records: collectRaw ? [] : undefined,
  }
}

function addToBucket(bucket: Bucket, numeric: number | undefined, record: Record<string, unknown>) {
  bucket.count++
  if (numeric !== undefined) {
    bucket.sum += numeric
    bucket.numericCount++
    if (numeric < bucket.min) bucket.min = numeric
    if (numeric > bucket.max) bucket.max = numeric
    if (bucket.values) bucket.values.push(numeric)
  }
  if (bucket.records) bucket.records.push(record)
}

function finalizeBucket(
  bucket: Bucket | undefined,
  aggregator: PivotAggregatorName,
  custom?: PivotAggregatorFn,
): PivotValue {
  if (!bucket) return { value: null, count: 0 }
  const { count, numericCount, sum, min, max } = bucket
  if (custom) {
    const value = custom(bucket.values ?? [], bucket.records ?? [])
    return { value: Number.isFinite(value) ? value : null, count }
  }
  if (aggregator === 'count') return { value: count, count }
  // Zero would read as a real result, and a minimum of nothing is not zero.
  if (!numericCount) return { value: null, count }
  return { value: { sum, avg: sum / numericCount, min, max }[aggregator], count }
}

function dimensionValue(record: Record<string, unknown>, field: string): string {
  const raw = record[field]
  if (raw === null || raw === undefined || raw === '') return NO_VALUE
  return String(raw)
}

function numericValue(record: Record<string, unknown>, field?: string): number | undefined {
  if (!field) return undefined
  const raw = record[field]
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : undefined
  if (typeof raw === 'string' && raw.trim() !== '') {
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : undefined
  }
  return undefined
}

const textComparer = (locale: string) => new Intl.Collator(locale, { numeric: true, sensitivity: 'base' }).compare

/**
 * Compute multidimensional pivot aggregation with hierarchical row subtotals,
 * row totals, column totals, and grand total in O(N).
 */
export function computePivot(
  data: readonly Record<string, unknown>[],
  config: {
    rows: readonly string[]
    columns?: readonly string[]
    valueField?: string
    aggregator?: PivotAggregatorName
    customAggregator?: PivotAggregatorFn
    sort?: PivotSort | null
    /** Locale of the alphabetical order. Defaults to `en-US`. */
    locale?: string
  },
): PivotModel {
  const textCompare = textComparer(config.locale ?? 'en-US')
  const rowFields = config.rows.filter(Boolean)
  const colFields = (config.columns ?? []).filter(Boolean)
  const aggregator = config.aggregator ?? 'sum'
  const custom = config.customAggregator
  const collectRaw = Boolean(custom)

  if (data.length === 0 || rowFields.length === 0) {
    return {
      columnKeys: [],
      roots: [],
      columnTotals: new Map(),
      grandTotal: 0,
      grandCount: 0,
      recordCount: data.length,
    }
  }

  interface MutableNode {
    key: string
    label: string
    path: string[]
    depth: number
    buckets: Map<string, Bucket>
    totalBucket: Bucket
    children: Map<string, MutableNode>
  }

  const colKeySet = new Set<string>()
  const colTotalBuckets = new Map<string, Bucket>()
  const grandBucket = createBucket(collectRaw)
  const rootMap = new Map<string, MutableNode>()

  for (const record of data) {
    if (!record || typeof record !== 'object') continue
    const num = numericValue(record, config.valueField)
    const colKey = colFields.length > 0
      ? colFields.map(field => dimensionValue(record, field)).join(' / ')
      : SINGLE_VALUE_COL

    colKeySet.add(colKey)
    let colTotal = colTotalBuckets.get(colKey)
    if (!colTotal) {
      colTotal = createBucket(collectRaw)
      colTotalBuckets.set(colKey, colTotal)
    }
    addToBucket(colTotal, num, record)
    addToBucket(grandBucket, num, record)

    let currentMap = rootMap
    const path: string[] = []
    for (let depth = 0; depth < rowFields.length; depth++) {
      const label = dimensionValue(record, rowFields[depth]!)
      path.push(label)
      const key = path.join(PATH_SEP)
      let node = currentMap.get(key)
      if (!node) {
        node = {
          key,
          label,
          path: [...path],
          depth,
          buckets: new Map(),
          totalBucket: createBucket(collectRaw),
          children: new Map(),
        }
        currentMap.set(key, node)
      }
      let cellBucket = node.buckets.get(colKey)
      if (!cellBucket) {
        cellBucket = createBucket(collectRaw)
        node.buckets.set(colKey, cellBucket)
      }
      addToBucket(cellBucket, num, record)
      addToBucket(node.totalBucket, num, record)
      currentMap = node.children
    }
  }

  const columnKeys = [...colKeySet].sort(textCompare)

  const finalizeNodes = (map: Map<string, MutableNode>): PivotRowNode[] => {
    const list: PivotRowNode[] = []
    for (const raw of map.values()) {
      const cells = new Map<string, PivotValue>()
      for (const colKey of columnKeys) {
        cells.set(colKey, finalizeBucket(raw.buckets.get(colKey), aggregator, custom))
      }
      const total = finalizeBucket(raw.totalBucket, aggregator, custom)
      list.push({
        key: raw.key,
        label: raw.label,
        path: raw.path,
        depth: raw.depth,
        cells,
        total: total.value,
        totalCount: total.count,
        children: finalizeNodes(raw.children),
      })
    }
    const sort = config.sort
    list.sort((a, b) => {
      if (!sort || sort.key === ROW_SORT_KEY) {
        const cmp = textCompare(a.label, b.label)
        return sort?.direction === 'desc' ? -cmp : cmp
      }
      const valueOf = (node: PivotRowNode) => sort.key === TOTAL_SORT_KEY ? node.total : node.cells.get(sort.key)?.value ?? null
      const va = valueOf(a)
      const vb = valueOf(b)
      // Rows without a value stay last, and equal rows stay in alphabetical order, in both directions.
      if (va === vb) return textCompare(a.label, b.label)
      if (va === null) return 1
      if (vb === null) return -1
      return sort.direction === 'desc' ? vb - va : va - vb
    })
    return list
  }

  const roots = finalizeNodes(rootMap)
  const columnTotals = new Map<string, PivotValue>()
  for (const colKey of columnKeys) {
    columnTotals.set(colKey, finalizeBucket(colTotalBuckets.get(colKey), aggregator, custom))
  }
  const grand = finalizeBucket(grandBucket, aggregator, custom)

  return {
    columnKeys,
    roots,
    columnTotals,
    grandTotal: grand.value,
    grandCount: grand.count,
    recordCount: data.length,
  }
}

/** Flatten visible pivot row nodes according to expanded group keys. */
export function flattenPivotRows(roots: readonly PivotRowNode[], expanded: ReadonlySet<string>): PivotRowNode[] {
  const flat: PivotRowNode[] = []
  const walk = (nodes: readonly PivotRowNode[]) => {
    for (const node of nodes) {
      flat.push(node)
      if (node.children.length > 0 && expanded.has(node.key)) {
        walk(node.children)
      }
    }
  }
  walk(roots)
  return flat
}

/** Compute the virtualized slice of rows for large pivot tables. */
export function computePivotWindow(
  totalRows: number,
  scrollTop: number,
  viewportHeight: number,
  rowHeight: number,
  overscan = 6,
): PivotWindow {
  if (totalRows <= 0) return { start: 0, end: 0, topSpacer: 0, bottomSpacer: 0 }
  const safeRowHeight = Math.max(24, rowHeight)
  const safeViewport = Math.max(safeRowHeight, viewportHeight)
  const visibleCount = Math.ceil(safeViewport / safeRowHeight)
  // The scroll position may be from a longer table.
  const rawStart = Math.min(Math.floor(Math.max(0, scrollTop) / safeRowHeight), Math.max(0, totalRows - visibleCount))
  const start = Math.max(0, rawStart - overscan)
  const end = Math.min(totalRows, rawStart + visibleCount + overscan)
  return {
    start,
    end,
    topSpacer: start * safeRowHeight,
    bottomSpacer: (totalRows - end) * safeRowHeight,
  }
}

const aggregatorNames: readonly PivotAggregatorName[] = ['sum', 'count', 'avg', 'min', 'max']
const ROW_LIMIT = 100

/** Renders and manages an interactive pivot table inside the element of an adapter. */
export class PivotTableController extends ViewController<PivotTableOptions> {
  private ownAggregator: PivotAggregatorName | undefined
  private ownSort: PivotSort | null | undefined
  private ownExpanded: ReadonlySet<string> | undefined
  private scrollTop = 0
  private model: PivotModel = computePivot([], { rows: [] })
  private visible: PivotRowNode[] = []
  /** What the model was computed from. Scrolling must not add up all records again. */
  private computed: readonly unknown[] | undefined

  private get labels(): PivotTableLabels {
    const { labels, i18n } = this.options
    const base = pivotTableLabels(undefined, i18n)
    return { ...base, ...labels, aggregators: { ...base.aggregators, ...labels?.aggregators } }
  }
  private get locale() { return this.options.locale ?? this.options.i18n?.locale }
  private get aggregator(): PivotAggregatorName { return this.options.aggregator ?? this.ownAggregator ?? 'sum' }
  private get sort(): PivotSort | null {
    const { sort } = this.options
    return (sort === undefined ? this.ownSort : sort) ?? null
  }
  private get expanded(): ReadonlySet<string> {
    const { expandedKeys } = this.options
    return expandedKeys === undefined ? this.ownExpanded ?? new Set() : new Set(expandedKeys)
  }
  private get wrapper(): HTMLElement | null { return this.root?.querySelector<HTMLElement>('.pivot-table-wrapper') ?? null }

  protected override adopt(root: HTMLElement) {
    const chosen = root.querySelector<HTMLSelectElement>('.pivot-table-agg-select')?.value as PivotAggregatorName | undefined
    if (chosen && this.options.aggregator === undefined) this.ownAggregator ??= chosen
    this.scrollTop = this.wrapper?.scrollTop ?? 0
  }

  /** The owner may have changed the records in place. */
  override sync(): void {
    this.computed = undefined
    super.sync()
  }

  protected listen(root: HTMLElement, signal: AbortSignal) {
    root.addEventListener('click', event => this.click(event), { signal })
    root.addEventListener('change', event => {
      if (event.target instanceof HTMLSelectElement) this.changeAggregator(event.target.value as PivotAggregatorName)
    }, { signal })
    // `scroll` does not bubble.
    root.addEventListener('scroll', event => {
      const { wrapper } = this
      if (event.target !== wrapper || !wrapper) return
      this.scrollTop = wrapper.scrollTop
      if (wrapper.dataset.virtualized) this.render()
    }, { capture: true, passive: true, signal })
  }

  protected override prepare() {
    const { options } = this
    this.ownAggregator ??= options.defaultAggregator ?? 'sum'
    if (this.ownSort === undefined) this.ownSort = options.defaultSort === undefined ? { key: ROW_SORT_KEY, direction: 'asc' } : options.defaultSort
    this.ownExpanded ??= new Set(options.defaultExpandedKeys)
    const { aggregator, sort } = this
    const { data = [], rows = [], columns = [], valueField, customAggregator } = options
    const { locale } = this
    const inputs = [data, rows.join(PATH_SEP), columns.join(PATH_SEP), valueField, aggregator, customAggregator, sort?.key, sort?.direction, locale]
    if (!this.computed || inputs.some((input, index) => input !== this.computed![index])) {
      this.computed = inputs
      this.model = computePivot(data, { rows, columns, valueField, aggregator, customAggregator, sort, locale })
    }
    this.visible = flattenPivotRows(this.model.roots, this.expanded)
  }

  /** The focused row can scroll out of a virtualized table. Focus on the table keeps the arrow keys scrolling. */
  protected override fallbackFocus(): null {
    this.wrapper?.focus({ preventScroll: true })
    return null
  }

  private changeAggregator(next: PivotAggregatorName) {
    const { options, labels } = this
    if (options.aggregator === undefined) this.ownAggregator = next
    this.announceOnce(() => this.aggregator === next, labels.aggregatorAnnouncement(labels.aggregators[next]))
    options.onAggregatorChange?.(next)
    this.render()
  }

  private columnLabel(key: string, labels: PivotTableLabels): string {
    if (key === ROW_SORT_KEY) return labels.rowsHeader
    if (key === TOTAL_SORT_KEY) return labels.total
    return key === SINGLE_VALUE_COL ? labels.valueHeader : key
  }

  private click(event: MouseEvent) {
    const { options, labels } = this
    const sortKey = eventElement(event, 'data-pivot-sort')?.dataset.pivotSort
    if (sortKey !== undefined) {
      const { sort } = this
      const direction = sort?.key === sortKey && sort.direction === 'asc' ? 'desc' : 'asc'
      const next: PivotSort = { key: sortKey, direction }
      if (options.sort === undefined) this.ownSort = next
      this.announceOnce(() => this.sort?.key === sortKey && this.sort.direction === direction, labels.sortedAnnouncement(this.columnLabel(sortKey, labels), direction))
      options.onSortChange?.(next)
      this.render()
      return
    }
    const rowKey = eventElement(event, 'data-pivot-expand')?.dataset.pivotExpand
    if (rowKey !== undefined) {
      const next = new Set(this.expanded)
      if (!next.delete(rowKey)) next.add(rowKey)
      if (options.expandedKeys === undefined) this.ownExpanded = next
      options.onExpandedChange?.([...next])
      this.render()
      return
    }
    const button = eventElement(event, 'data-pivot-cell-row')
    const row = button && this.visible.find(node => node.key === button.dataset.pivotCellRow)
    const columnKey = button?.dataset.pivotCellCol
    const cell = columnKey === undefined ? undefined : row?.cells.get(columnKey)
    if (row && cell) options.onCellSelect?.({ rowKey: row.key, rowPath: [...row.path], columnKey: columnKey!, ...cell })
  }

  protected override rootAttributes() { return this.rootName(this.options.label, this.labels.table) }

  protected content(): ViewContent {
    const { options, labels, model, visible } = this
    const name = this.name(options.label, labels.table)
    const virtualized = visible.length > 0 && (options.virtualized ?? visible.length > ROW_LIMIT)
    const maxHeight = Math.max(120, options.maxHeight ?? 420)
    return [
      model.recordCount > 0 && view('div', { class: 'pivot-table-toolbar' },
        view('p', { class: 'pivot-table-summary' }, labels.summary(visible.length, model.recordCount)),
        (options.showAggregatorControl ?? true) && !options.customAggregator && view('label', { class: 'pivot-table-controls' },
          view('span', { class: 'pivot-table-agg-label' }, labels.aggregatorLabel),
          view('select', { class: 'pivot-table-agg-select', value: this.aggregator },
            aggregatorNames.map(value => view('option', { key: value, value }, labels.aggregators[value]))))),
      // Focusable, so a keyboard can scroll a table without controls.
      view('div', {
        class: 'pivot-table-wrapper',
        'data-virtualized': virtualized,
        style: virtualized ? { 'max-block-size': `${maxHeight}px` } : undefined,
        ...(visible.length > 0 && { role: 'group', tabindex: 0, ...name }),
      }, visible.length ? this.table(name, virtualized ? maxHeight : undefined) : view('p', { class: 'pivot-table-empty' }, labels.empty)),
      view('p', { class: 'pivot-table-status', role: 'status', 'aria-live': 'polite' }, this.status),
    ]
  }

  /** `viewport` is the height of the scroll area when only the rows in view are rendered. */
  private table(name: Record<string, string>, viewport: number | undefined): ViewElement {
    const { options, labels, model, visible, sort, expanded, aggregator } = this
    const { showRowTotals = true, showColumnTotals = true } = options
    const rowHeight = Math.max(24, options.rowHeight ?? 36)
    const numbers = new Intl.NumberFormat(this.locale ?? 'en-US', { maximumFractionDigits: 2 })
    const format = (value: number) => options.formatValue ? options.formatValue(value, aggregator)
      // Rounded first, so that a tiny loss is not shown as "-0".
      : numbers.format(Math.round(value * 100) / 100 || 0)
    const text = ({ value, count }: PivotValue): ViewContent => value === null || !count
      ? [view('span', { 'aria-hidden': 'true' }, NO_VALUE), view('span', { class: 'pivot-table-sr' }, labels.noValue)]
      : format(value)
    const selectable = options.selectableCells ?? Boolean(options.onCellSelect)

    const header = (key: string, extra: string) => {
      const direction = sort?.key === key ? sort.direction : undefined
      return view('th', {
        key: `column-${key}`,
        scope: 'col',
        class: `pivot-table-th ${extra}`,
        'aria-sort': direction ? `${direction}ending` : 'none',
        'data-sort-direction': direction,
      }, view('button', { type: 'button', class: 'pivot-table-sort', 'data-pivot-sort': key }, this.columnLabel(key, labels)))
    }

    const row = (node: PivotRowNode, index: number) => {
      const open = expanded.has(node.key)
      const parents = node.path.slice(0, -1).join(', ')
      return view('tr', {
        key: `row-${node.key}`,
        class: 'pivot-table-row',
        'aria-rowindex': viewport === undefined ? undefined : index + 2,
        'data-depth': node.depth,
        'data-row-key': node.key,
        style: viewport === undefined ? undefined : { 'block-size': `${rowHeight}px` },
      },
      view('th', { scope: 'row', class: 'pivot-table-row-header' },
        view('div', { class: 'pivot-table-row-label', style: node.depth ? { 'padding-inline-start': `${node.depth * 1.25}rem` } : undefined },
          node.children.length > 0 && view('button', {
            type: 'button',
            class: 'pivot-table-expand',
            'aria-expanded': open,
            'aria-label': open ? labels.collapseRow(node.label) : labels.expandRow(node.label),
            'data-pivot-expand': node.key,
          }, open ? '−' : '+'),
          // The indent shows the parent only to people who see it.
          parents && view('span', { class: 'pivot-table-sr' }, `${parents}: `),
          view('span', { class: 'pivot-table-row-text' }, node.label))),
      model.columnKeys.map(key => {
        const cell = node.cells.get(key)!
        return view('td', { key: `cell-${key}`, class: 'pivot-table-cell' }, selectable && cell.count > 0
          ? view('button', {
            type: 'button',
            class: 'pivot-table-cell-btn',
            'aria-label': labels.cell(node.path.join(', '), this.columnLabel(key, labels), cell.value === null ? labels.noValue : format(cell.value)),
            'data-pivot-cell-row': node.key,
            'data-pivot-cell-col': key,
          }, cell.value === null ? NO_VALUE : format(cell.value))
          : text(cell))
      }),
      showRowTotals && view('td', { key: 'total', class: 'pivot-table-cell pivot-table-total-cell' }, text({ value: node.total, count: node.totalCount })))
    }

    const range = viewport === undefined
      ? { start: 0, end: visible.length, topSpacer: 0, bottomSpacer: 0 }
      : computePivotWindow(visible.length, this.scrollTop, this.wrapper?.clientHeight || viewport, rowHeight)
    const spacer = (key: string, size: number) => size > 0 && view('tr', { key, class: 'pivot-table-spacer', 'aria-hidden': 'true' },
      view('td', { colspan: 1 + model.columnKeys.length + (showRowTotals ? 1 : 0), style: { 'block-size': `${size}px` } }))

    return view('table', {
      class: 'pivot-table-grid',
      ...name,
      'aria-rowcount': viewport === undefined ? undefined : visible.length + (showColumnTotals ? 2 : 1),
    },
    view('thead', { class: 'pivot-table-head' }, view('tr', { 'aria-rowindex': viewport === undefined ? undefined : 1 },
      header(ROW_SORT_KEY, 'pivot-table-row-col'),
      model.columnKeys.map(key => header(key, 'pivot-table-num-col')),
      showRowTotals && header(TOTAL_SORT_KEY, 'pivot-table-num-col pivot-table-total-col'))),
    view('tbody', { class: 'pivot-table-body' },
      spacer('before', range.topSpacer),
      visible.slice(range.start, range.end).map((node, index) => row(node, range.start + index)),
      spacer('after', range.bottomSpacer)),
    showColumnTotals && view('tfoot', { class: 'pivot-table-foot' },
      view('tr', { class: 'pivot-table-grand-total', 'aria-rowindex': viewport === undefined ? undefined : visible.length + 2 },
        view('th', { scope: 'row', class: 'pivot-table-row-header' }, view('div', { class: 'pivot-table-row-label' }, labels.grandTotal)),
        model.columnKeys.map(key => view('td', { key: `cell-${key}`, class: 'pivot-table-cell pivot-table-total-cell' }, text(model.columnTotals.get(key)!))),
        showRowTotals && view('td', { key: 'total', class: 'pivot-table-cell pivot-table-total-cell pivot-table-grand-cell' },
          text({ value: model.grandTotal, count: model.grandCount })))))
  }
}
