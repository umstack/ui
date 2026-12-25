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
  value: number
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
  /** Fixed row height in pixels when virtualized. Defaults to 36 (min 24). */
  rowHeight?: number
  /** Scroll viewport max height in pixels when virtualized. Defaults to 420. */
  maxHeight?: number
  formatValue?: (value: number, aggregator: PivotAggregatorName) => string
  label?: string
  labels?: Partial<PivotTableLabels>
  onAggregatorChange?: (aggregator: PivotAggregatorName) => void
  onSortChange?: (sort: PivotSort | null) => void
  onExpandedChange?: (keys: string[]) => void
  onCellSelect?: (cell: PivotCellSelection) => void
}

export interface PivotRowNode {
  key: string
  label: string
  path: string[]
  depth: number
  cells: Map<string, { value: number; count: number }>
  total: number
  totalCount: number
  children: PivotRowNode[]
}

export interface PivotModel {
  columnKeys: string[]
  roots: PivotRowNode[]
  columnTotals: Map<string, { value: number; count: number }>
  grandTotal: number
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

const defaultLabels: PivotTableLabels = {
  table: 'Pivot table',
  rowsHeader: 'Group',
  valueHeader: 'Value',
  total: 'Total',
  grandTotal: 'Grand total',
  empty: 'No data to summarize',
  aggregatorLabel: 'Aggregation',
  aggregators: {
    sum: 'Sum',
    count: 'Count',
    avg: 'Average',
    min: 'Min',
    max: 'Max',
  },
  expandRow: label => `Expand ${label}`,
  collapseRow: label => `Collapse ${label}`,
  sortedAnnouncement: (column, direction) => `Sorted by ${column}, ${direction === 'asc' ? 'ascending' : 'descending'}`,
  aggregatorAnnouncement: aggregator => `Aggregation changed to ${aggregator}`,
  summary: (rows, records) => `${rows} ${rows === 1 ? 'group' : 'groups'} from ${records} ${records === 1 ? 'record' : 'records'}`,
}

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
): { value: number; count: number } {
  if (!bucket || bucket.count === 0) return { value: 0, count: 0 }
  if (custom) {
    const val = custom(bucket.values ?? [], bucket.records ?? [])
    return { value: Number.isFinite(val) ? val : 0, count: bucket.count }
  }
  switch (aggregator) {
    case 'count':
      return { value: bucket.count, count: bucket.count }
    case 'sum':
      return { value: bucket.sum, count: bucket.count }
    case 'avg':
      return { value: bucket.numericCount > 0 ? bucket.sum / bucket.numericCount : 0, count: bucket.count }
    case 'min':
      return { value: bucket.numericCount > 0 ? bucket.min : 0, count: bucket.count }
    case 'max':
      return { value: bucket.numericCount > 0 ? bucket.max : 0, count: bucket.count }
  }
}

function dimensionValue(record: Record<string, unknown>, field: string): string {
  const raw = record[field]
  if (raw === null || raw === undefined || raw === '') return '—'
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

const textCompare = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })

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
  },
): PivotModel {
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
      const cells = new Map<string, { value: number; count: number }>()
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
      const va = sort.key === TOTAL_SORT_KEY ? a.total : (a.cells.get(sort.key)?.value ?? 0)
      const vb = sort.key === TOTAL_SORT_KEY ? b.total : (b.cells.get(sort.key)?.value ?? 0)
      const cmp = va === vb ? textCompare(a.label, b.label) : va - vb
      return sort.direction === 'desc' ? -cmp : cmp
    })
    return list
  }

  const roots = finalizeNodes(rootMap)
  const columnTotals = new Map<string, { value: number; count: number }>()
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
  const safeScroll = Math.max(0, scrollTop)
  const rawStart = Math.floor(safeScroll / safeRowHeight)
  const visibleCount = Math.ceil(safeViewport / safeRowHeight)
  const start = Math.max(0, rawStart - overscan)
  const end = Math.min(totalRows, rawStart + visibleCount + overscan)
  return {
    start,
    end,
    topSpacer: start * safeRowHeight,
    bottomSpacer: (totalRows - end) * safeRowHeight,
  }
}

function defaultFormatNumber(value: number, aggregator: PivotAggregatorName): string {
  if (!Number.isFinite(value)) return '0'
  if (aggregator === 'count') return Math.round(value).toLocaleString('en-US')
  const rounded = Math.round(value * 100) / 100
  return rounded.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

/** Framework-independent controller rendering an accessible interactive pivot table with totals and optional virtualization. */
export class PivotTableController {
  private readonly root: HTMLElement
  private readonly readOptions: () => PivotTableOptions
  private connected = false
  private abort: AbortController | undefined
  private internalAggregator: PivotAggregatorName | undefined
  private internalSort: PivotSort | null | undefined
  private internalExpanded: Set<string> | undefined
  private scrollTop = 0
  private announcement = ''

  private toolbarEl: HTMLDivElement | undefined
  private summaryEl: HTMLParagraphElement | undefined
  private aggregatorLabelEl: HTMLLabelElement | undefined
  private aggregatorSelect: HTMLSelectElement | undefined
  private wrapperEl: HTMLDivElement | undefined
  private statusEl: HTMLParagraphElement | undefined

  constructor(root: HTMLElement, readOptions: () => PivotTableOptions) {
    this.root = root
    this.readOptions = readOptions
  }

  connect() {
    if (this.connected) return
    this.connected = true
    this.abort = new AbortController()
    const options = this.readOptions()
    if (this.internalAggregator === undefined) {
      this.internalAggregator = options.defaultAggregator ?? 'sum'
    }
    if (this.internalSort === undefined) {
      this.internalSort = options.defaultSort ?? { key: ROW_SORT_KEY, direction: 'asc' }
    }
    if (this.internalExpanded === undefined) {
      this.internalExpanded = new Set(options.defaultExpandedKeys ?? [])
    }
    this.buildShell()
    this.sync()
  }

  disconnect() {
    if (!this.connected) return
    this.connected = false
    this.abort?.abort()
    this.abort = undefined
  }

  sync() {
    if (!this.connected) return
    this.render(this.readOptions())
  }

  private labels(options: PivotTableOptions): PivotTableLabels {
    const partial = options.labels
    return {
      ...defaultLabels,
      ...partial,
      aggregators: { ...defaultLabels.aggregators, ...partial?.aggregators },
    }
  }

  private currentAggregator(options: PivotTableOptions): PivotAggregatorName {
    return options.aggregator ?? this.internalAggregator ?? 'sum'
  }

  private currentSort(options: PivotTableOptions): PivotSort | null {
    return options.sort !== undefined ? options.sort : (this.internalSort ?? null)
  }

  private currentExpanded(options: PivotTableOptions): Set<string> {
    if (options.expandedKeys !== undefined) return new Set(options.expandedKeys)
    return this.internalExpanded ?? new Set()
  }

  private buildShell() {
    const signal = this.abort!.signal
    this.root.replaceChildren()

    const toolbar = document.createElement('div')
    toolbar.className = 'pivot-table-toolbar'

    const summary = document.createElement('p')
    summary.className = 'pivot-table-summary'

    const controlGroup = document.createElement('div')
    controlGroup.className = 'pivot-table-controls'

    const selectId = `um-pivot-agg-${Math.random().toString(36).slice(2, 9)}`
    const aggLabel = document.createElement('label')
    aggLabel.className = 'pivot-table-agg-label'
    aggLabel.htmlFor = selectId

    const aggSelect = document.createElement('select')
    aggSelect.id = selectId
    aggSelect.className = 'pivot-table-agg-select'
    aggSelect.addEventListener('change', () => {
      const next = aggSelect.value as PivotAggregatorName
      const options = this.readOptions()
      if (options.aggregator === undefined) this.internalAggregator = next
      const labels = this.labels(options)
      this.announce(labels.aggregatorAnnouncement(labels.aggregators[next]))
      options.onAggregatorChange?.(next)
      this.render(options)
    }, { signal })

    controlGroup.append(aggLabel, aggSelect)
    toolbar.append(summary, controlGroup)

    const wrapper = document.createElement('div')
    wrapper.className = 'pivot-table-wrapper'
    wrapper.addEventListener('click', event => this.onTableClick(event), { signal })
    wrapper.addEventListener('scroll', () => {
      this.scrollTop = wrapper.scrollTop
      const options = this.readOptions()
      this.renderTableOnly(options)
    }, { passive: true, signal })

    const status = document.createElement('p')
    status.className = 'pivot-table-status'
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')

    this.toolbarEl = toolbar
    this.summaryEl = summary
    this.aggregatorLabelEl = aggLabel
    this.aggregatorSelect = aggSelect
    this.wrapperEl = wrapper
    this.statusEl = status
    this.root.append(toolbar, wrapper, status)
  }

  private announce(message: string) {
    this.announcement = message
    if (this.statusEl) this.statusEl.textContent = message
  }

  private onTableClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null
    if (!target) return
    const options = this.readOptions()
    const labels = this.labels(options)

    const sortBtn = target.closest<HTMLButtonElement>('[data-pivot-sort]')
    if (sortBtn) {
      const key = sortBtn.dataset.pivotSort!
      const current = this.currentSort(options)
      const direction: PivotSortDirection = current?.key === key && current.direction === 'asc' ? 'desc' : 'asc'
      const next: PivotSort = { key, direction }
      if (options.sort === undefined) this.internalSort = next
      const colName = key === ROW_SORT_KEY ? labels.rowsHeader : key === TOTAL_SORT_KEY ? labels.total : key
      this.announce(labels.sortedAnnouncement(colName, direction))
      options.onSortChange?.(next)
      this.render(options)
      this.wrapperEl?.querySelector<HTMLButtonElement>(`[data-pivot-sort="${CSS.escape(key)}"]`)?.focus()
      return
    }

    const expandBtn = target.closest<HTMLButtonElement>('[data-pivot-expand]')
    if (expandBtn) {
      const key = expandBtn.dataset.pivotExpand!
      const current = this.currentExpanded(options)
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      if (options.expandedKeys === undefined) this.internalExpanded = next
      options.onExpandedChange?.([...next])
      this.render(options)
      this.wrapperEl?.querySelector<HTMLButtonElement>(`[data-pivot-expand="${CSS.escape(key)}"]`)?.focus()
      return
    }

    const cellBtn = target.closest<HTMLButtonElement>('[data-pivot-cell-row]')
    if (cellBtn && options.onCellSelect) {
      const rowKey = cellBtn.dataset.pivotCellRow!
      const columnKey = cellBtn.dataset.pivotCellCol!
      const value = Number(cellBtn.dataset.pivotCellVal ?? 0)
      const count = Number(cellBtn.dataset.pivotCellCount ?? 0)
      options.onCellSelect({
        rowKey,
        rowPath: rowKey.split(PATH_SEP),
        columnKey,
        value,
        count,
      })
    }
  }

  private render(options: PivotTableOptions) {
    const labels = this.labels(options)
    const aggregator = this.currentAggregator(options)
    const showControl = (options.showAggregatorControl ?? true) && !options.customAggregator

    const ariaLabel = options.label ?? this.root.getAttribute('aria-label') ?? labels.table
    if (!this.root.hasAttribute('aria-labelledby')) {
      this.root.setAttribute('aria-label', ariaLabel)
    }

    if (this.aggregatorLabelEl && this.aggregatorSelect) {
      this.aggregatorLabelEl.textContent = labels.aggregatorLabel
      this.aggregatorLabelEl.parentElement!.hidden = !showControl
      const names: PivotAggregatorName[] = ['sum', 'count', 'avg', 'min', 'max']
      if (this.aggregatorSelect.options.length !== names.length) {
        this.aggregatorSelect.replaceChildren()
        for (const name of names) {
          const opt = document.createElement('option')
          opt.value = name
          opt.textContent = labels.aggregators[name]
          this.aggregatorSelect.append(opt)
        }
      } else {
        names.forEach((name, i) => {
          const opt = this.aggregatorSelect!.options[i]!
          if (opt.textContent !== labels.aggregators[name]) opt.textContent = labels.aggregators[name]
        })
      }
      this.aggregatorSelect.value = aggregator
    }

    this.renderTableOnly(options)
    if (this.statusEl && this.statusEl.textContent !== this.announcement) {
      this.statusEl.textContent = this.announcement
    }
  }

  private renderTableOnly(options: PivotTableOptions) {
    const labels = this.labels(options)
    const aggregator = this.currentAggregator(options)
    const sort = this.currentSort(options)
    const expanded = this.currentExpanded(options)
    const format = options.formatValue ?? defaultFormatNumber
    const showRowTotals = options.showRowTotals ?? true
    const showColumnTotals = options.showColumnTotals ?? true

    const model = computePivot(options.data ?? [], {
      rows: options.rows ?? [],
      columns: options.columns,
      valueField: options.valueField,
      aggregator,
      customAggregator: options.customAggregator,
      sort,
    })

    const flatRows = flattenPivotRows(model.roots, expanded)

    if (this.toolbarEl) {
      this.toolbarEl.hidden = model.recordCount === 0
    }
    if (this.summaryEl) {
      this.summaryEl.textContent = labels.summary(flatRows.length, model.recordCount)
    }

    const wrapper = this.wrapperEl!
    wrapper.replaceChildren()

    if (flatRows.length === 0) {
      const empty = document.createElement('p')
      empty.className = 'pivot-table-empty'
      empty.textContent = labels.empty
      wrapper.append(empty)
      return
    }

    const isVirtualized = options.virtualized ?? flatRows.length > 100
    const rowHeight = Math.max(24, options.rowHeight ?? 36)
    const maxHeight = Math.max(120, options.maxHeight ?? 420)
    if (isVirtualized) {
      wrapper.dataset.virtualized = 'true'
      wrapper.style.maxBlockSize = `${maxHeight}px`
    } else {
      delete wrapper.dataset.virtualized
      wrapper.style.removeProperty('max-block-size')
    }

    const colSpanAll = 1 + model.columnKeys.length + (showRowTotals ? 1 : 0)
    const ariaLabel = options.label ?? this.root.getAttribute('aria-label') ?? labels.table

    const table = document.createElement('table')
    table.className = 'pivot-table-grid'
    table.setAttribute('aria-label', ariaLabel)
    if (isVirtualized) {
      table.setAttribute('aria-rowcount', String(flatRows.length + 1 + (showColumnTotals ? 1 : 0)))
    }

    const makeSortTh = (key: string, text: string, extraClass = '') => {
      const th = document.createElement('th')
      th.scope = 'col'
      th.className = `pivot-table-th ${extraClass}`.trim()
      const dir = sort?.key === key ? sort.direction : undefined
      th.setAttribute('aria-sort', dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none')
      if (dir) th.dataset.sortDirection = dir
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'pivot-table-sort'
      btn.dataset.pivotSort = key
      btn.textContent = text
      th.append(btn)
      return th
    }

    const thead = document.createElement('thead')
    thead.className = 'pivot-table-head'
    const headRow = document.createElement('tr')
    headRow.append(makeSortTh(ROW_SORT_KEY, labels.rowsHeader, 'pivot-table-row-col'))
    for (const colKey of model.columnKeys) {
      const displayCol = colKey === SINGLE_VALUE_COL ? labels.valueHeader : colKey
      headRow.append(makeSortTh(colKey, displayCol, 'pivot-table-num-col'))
    }
    if (showRowTotals) {
      headRow.append(makeSortTh(TOTAL_SORT_KEY, labels.total, 'pivot-table-num-col pivot-table-total-col'))
    }
    thead.append(headRow)
    table.append(thead)

    const tbody = document.createElement('tbody')
    tbody.className = 'pivot-table-body'

    const win = isVirtualized
      ? computePivotWindow(flatRows.length, this.scrollTop, wrapper.clientHeight || maxHeight, rowHeight)
      : { start: 0, end: flatRows.length, topSpacer: 0, bottomSpacer: 0 }

    if (isVirtualized && win.topSpacer > 0) {
      const spacerTr = document.createElement('tr')
      spacerTr.className = 'pivot-table-spacer'
      spacerTr.setAttribute('aria-hidden', 'true')
      const spacerTd = document.createElement('td')
      spacerTd.colSpan = colSpanAll
      spacerTd.style.blockSize = `${win.topSpacer}px`
      spacerTr.append(spacerTd)
      tbody.append(spacerTr)
    }

    const interactiveCells = Boolean(options.onCellSelect)
    for (let i = win.start; i < win.end; i++) {
      const node = flatRows[i]!
      const tr = document.createElement('tr')
      tr.className = 'pivot-table-row'
      tr.dataset.depth = String(node.depth)
      tr.dataset.rowKey = node.key
      if (isVirtualized) {
        tr.setAttribute('aria-rowindex', String(i + 2))
        tr.style.blockSize = `${rowHeight}px`
      }

      const rowTh = document.createElement('th')
      rowTh.scope = 'row'
      rowTh.className = 'pivot-table-row-header'
      if (node.depth > 0) {
        rowTh.style.paddingInlineStart = `${0.75 + node.depth * 1.25}rem`
      }
      if (node.children.length > 0) {
        const isExpanded = expanded.has(node.key)
        const toggle = document.createElement('button')
        toggle.type = 'button'
        toggle.className = 'pivot-table-expand'
        toggle.dataset.pivotExpand = node.key
        toggle.setAttribute('aria-expanded', String(isExpanded))
        toggle.setAttribute('aria-label', isExpanded ? labels.collapseRow(node.label) : labels.expandRow(node.label))
        toggle.textContent = isExpanded ? '−' : '+'
        rowTh.append(toggle)
      }
      const labelSpan = document.createElement('span')
      labelSpan.textContent = node.label
      rowTh.append(labelSpan)
      tr.append(rowTh)

      for (const colKey of model.columnKeys) {
        const cell = node.cells.get(colKey) ?? { value: 0, count: 0 }
        const td = document.createElement('td')
        td.className = 'pivot-table-cell'
        const formatted = cell.count === 0 ? '—' : format(cell.value, aggregator)
        if (interactiveCells && cell.count > 0) {
          const btn = document.createElement('button')
          btn.type = 'button'
          btn.className = 'pivot-table-cell-btn'
          btn.dataset.pivotCellRow = node.key
          btn.dataset.pivotCellCol = colKey
          btn.dataset.pivotCellVal = String(cell.value)
          btn.dataset.pivotCellCount = String(cell.count)
          btn.textContent = formatted
          td.append(btn)
        } else {
          td.textContent = formatted
        }
        tr.append(td)
      }

      if (showRowTotals) {
        const totalTd = document.createElement('td')
        totalTd.className = 'pivot-table-cell pivot-table-total-cell'
        totalTd.textContent = format(node.total, aggregator)
        tr.append(totalTd)
      }

      tbody.append(tr)
    }

    if (isVirtualized && win.bottomSpacer > 0) {
      const spacerTr = document.createElement('tr')
      spacerTr.className = 'pivot-table-spacer'
      spacerTr.setAttribute('aria-hidden', 'true')
      const spacerTd = document.createElement('td')
      spacerTd.colSpan = colSpanAll
      spacerTd.style.blockSize = `${win.bottomSpacer}px`
      spacerTr.append(spacerTd)
      tbody.append(spacerTr)
    }

    table.append(tbody)

    if (showColumnTotals) {
      const tfoot = document.createElement('tfoot')
      tfoot.className = 'pivot-table-foot'
      const footTr = document.createElement('tr')
      footTr.className = 'pivot-table-grand-total'

      const grandTh = document.createElement('th')
      grandTh.scope = 'row'
      grandTh.className = 'pivot-table-row-header'
      grandTh.textContent = labels.grandTotal
      footTr.append(grandTh)

      for (const colKey of model.columnKeys) {
        const colTotal = model.columnTotals.get(colKey) ?? { value: 0, count: 0 }
        const td = document.createElement('td')
        td.className = 'pivot-table-cell pivot-table-total-cell'
        td.textContent = colTotal.count === 0 ? '—' : format(colTotal.value, aggregator)
        footTr.append(td)
      }

      if (showRowTotals) {
        const grandTd = document.createElement('td')
        grandTd.className = 'pivot-table-cell pivot-table-total-cell pivot-table-grand-cell'
        grandTd.textContent = format(model.grandTotal, aggregator)
        footTr.append(grandTd)
      }

      tfoot.append(footTr)
      table.append(tfoot)
    }

    wrapper.append(table)
  }
}
