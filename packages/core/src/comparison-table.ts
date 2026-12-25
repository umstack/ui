import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { view } from './element-view.js'
import type { ViewContent, ViewElement } from './element-view.js'
import { eventElement, ViewController } from './element-view-controller.js'

export type ComparisonCellStatus = 'included' | 'excluded' | 'partial' | 'neutral'

export interface ComparisonCellObject {
  label?: string
  status?: ComparisonCellStatus
  note?: string
}

export type ComparisonCellValue = boolean | string | number | null | undefined | ComparisonCellObject

export interface ComparisonColumn {
  key: string
  label: string
  subtitle?: string
  price?: string
  badge?: string
  highlighted?: boolean
  actionLabel?: string
  disabled?: boolean
}

export interface ComparisonRow {
  key: string
  label: string
  description?: string
  group?: string
  values: Record<string, ComparisonCellValue>
}

export interface ComparisonTableLabels {
  table: string
  featureColumn: string
  differencesOnly: string
  included: string
  notIncluded: string
  partial: string
  /** Spoken for a cell without a value, which shows a dash. */
  notSpecified: string
  empty: string
  noDifferences: string
  summary: (visible: number, total: number) => string
  toggleGroup: (group: string, expanded: boolean) => string
  differencesAnnouncement: (onlyDifferences: boolean, visible: number) => string
}

export interface ComparisonTableOptions {
  columns: readonly ComparisonColumn[]
  rows: readonly ComparisonRow[]
  label?: string
  differencesOnly?: boolean
  defaultDifferencesOnly?: boolean
  highlightedColumn?: string
  /** Keeps the plan names in view. The table then scrolls inside `--comparison-table-max-height`. Defaults to true. */
  stickyHeader?: boolean
  hideToolbar?: boolean
  collapsibleGroups?: boolean
  labels?: Partial<ComparisonTableLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
  onDifferencesOnlyChange?: (differencesOnly: boolean) => void
  onColumnAction?: (columnKey: string, column: ComparisonColumn) => void
}

export interface NormalizedComparisonCell {
  text: string
  status: ComparisonCellStatus
  symbol: string
  note?: string
  /** Equal for cells that read the same, whatever form their value has. */
  comparableKey: string
}

export interface ComparisonRowView {
  row: ComparisonRow
  cells: NormalizedComparisonCell[]
  differs: boolean
}

export interface ComparisonGroupView {
  name: string | undefined
  rows: ComparisonRowView[]
}

export interface ComparisonModel {
  groups: ComparisonGroupView[]
  totalRows: number
  visibleRows: number
  differingRows: number
}

const comparisonTableLabels = /* @__PURE__ */ labelTable<ComparisonTableLabels>(({ t }) => ({
  table: t('comparisonTable.table', 'Comparison table'),
  featureColumn: t('comparisonTable.featureColumn', 'Feature'),
  differencesOnly: t('comparisonTable.differencesOnly', 'Differences only'),
  included: t('comparisonTable.included', 'Included'),
  notIncluded: t('comparisonTable.notIncluded', 'Not included'),
  partial: t('comparisonTable.partial', 'Partial'),
  notSpecified: t('comparisonTable.notSpecified', 'Not specified'),
  empty: t('comparisonTable.empty', 'No features to compare'),
  noDifferences: t('comparisonTable.noDifferences', 'All compared plans have identical values.'),
  summary: (visible, count) => t('comparisonTable.summary', { one: '{visible} of {count} feature', other: '{visible} of {count} features' }, { visible, count }),
  toggleGroup: (group, expanded) => (expanded
    ? t('comparisonTable.collapseGroup', 'Collapse {group}', { group })
    : t('comparisonTable.expandGroup', 'Expand {group}', { group })),
  differencesAnnouncement: (only, count) => (only
    ? t('comparisonTable.showingDifferences', { one: 'Showing differences only: {count} feature', other: 'Showing differences only: {count} features' }, { count })
    : t('comparisonTable.showingAll', { one: 'Showing all {count} feature', other: 'Showing all {count} features' }, { count })),
}))

const STATUS_SYMBOL: Record<ComparisonCellStatus, string> = { included: '✓', excluded: '−', partial: '◐', neutral: '' }
const NO_VALUE = '—'

const statusName = (status: ComparisonCellStatus, labels: ComparisonTableLabels) =>
  ({ included: labels.included, excluded: labels.notIncluded, partial: labels.partial, neutral: undefined })[status]

/** Normalize a raw cell value into accessible text, status, symbol, and equality key. */
export function normalizeComparisonCell(
  value: ComparisonCellValue,
  labels: ComparisonTableLabels = comparisonTableLabels(),
): NormalizedComparisonCell {
  const cell: ComparisonCellObject = typeof value === 'boolean' ? { status: value ? 'included' : 'excluded' }
    : typeof value === 'object' ? value ?? {}
      : { label: value === undefined ? undefined : String(value) }
  const status = cell.status ?? 'neutral'
  const text = cell.label || statusName(status, labels) || NO_VALUE
  return { text, status, symbol: STATUS_SYMBOL[status], note: cell.note, comparableKey: JSON.stringify([status, text, cell.note ?? '']) }
}

/** Build grouped comparison rows and detect differing rows in O(R * C). */
export function buildComparisonModel(
  columns: readonly ComparisonColumn[],
  rows: readonly ComparisonRow[],
  options: { differencesOnly?: boolean; labels?: ComparisonTableLabels } = {},
): ComparisonModel {
  const labels = options.labels ?? comparisonTableLabels()
  const onlyDiffs = Boolean(options.differencesOnly)
  const groupOrder: (string | undefined)[] = []
  const groupMap = new Map<string | undefined, ComparisonRowView[]>()

  let totalRows = 0
  let differingRows = 0
  let visibleRows = 0

  for (const row of rows) {
    if (!row || typeof row.key !== 'string') continue
    totalRows++
    const cells: NormalizedComparisonCell[] = []
    let firstKey: string | undefined
    let differs = false
    for (let i = 0; i < columns.length; i++) {
      const col = columns[i]!
      const normalized = normalizeComparisonCell(row.values?.[col.key], labels)
      cells.push(normalized)
      if (i === 0) firstKey = normalized.comparableKey
      else if (normalized.comparableKey !== firstKey) differs = true
    }
    if (differs) differingRows++
    if (onlyDiffs && !differs) continue
    visibleRows++
    const groupKey = row.group || undefined
    let list = groupMap.get(groupKey)
    if (!list) {
      list = []
      groupMap.set(groupKey, list)
      groupOrder.push(groupKey)
    }
    list.push({ row, cells, differs })
  }

  const groups: ComparisonGroupView[] = groupOrder.map(name => ({
    name,
    rows: groupMap.get(name)!,
  }))

  return { groups, totalRows, visibleRows, differingRows }
}

/** Renders and manages a side-by-side comparison inside the element of an adapter. */
export class ComparisonTableController extends ViewController<ComparisonTableOptions> {
  private ownDifferencesOnly: boolean | undefined
  private readonly collapsedGroups = new Set<string>()

  private get labels(): ComparisonTableLabels { return comparisonTableLabels(this.options.labels, this.options.i18n) }
  private get differencesOnly(): boolean { return this.options.differencesOnly ?? this.ownDifferencesOnly ?? false }

  protected listen(root: HTMLElement, signal: AbortSignal) {
    root.addEventListener('click', event => this.click(event), { signal })
  }

  protected override prepare() {
    this.ownDifferencesOnly ??= this.options.defaultDifferencesOnly ?? false
  }

  protected override fallbackFocus(): HTMLElement | null {
    return this.find('data-comparison-diff-toggle') ?? this.root!.querySelector<HTMLElement>('.comparison-table-wrapper')
  }

  private toggleDifferences() {
    const { options, labels } = this
    const next = !this.differencesOnly
    if (options.differencesOnly === undefined) this.ownDifferencesOnly = next
    const { visibleRows } = buildComparisonModel(options.columns ?? [], options.rows ?? [], { differencesOnly: next, labels })
    this.announceOnce(() => this.differencesOnly === next, labels.differencesAnnouncement(next, visibleRows))
    options.onDifferencesOnlyChange?.(next)
    this.render()
  }

  private click(event: MouseEvent) {
    if (eventElement(event, 'data-comparison-diff-toggle')) {
      this.toggleDifferences()
      return
    }
    const group = eventElement(event, 'data-comparison-group')?.dataset.comparisonGroup
    if (group !== undefined) {
      if (!this.collapsedGroups.delete(group)) this.collapsedGroups.add(group)
      this.render()
      return
    }
    const key = eventElement(event, 'data-comparison-action')?.dataset.comparisonAction
    const column = key === undefined ? undefined : this.options.columns?.find(item => item.key === key)
    if (column && !column.disabled) this.options.onColumnAction?.(column.key, column)
  }

  protected override rootAttributes() {
    return {
      ...this.rootName(this.options.label, this.labels.table),
      'data-sticky-header': this.options.stickyHeader ?? true ? 'true' : undefined,
      'data-differences-only': this.differencesOnly ? 'true' : undefined,
    }
  }

  protected content(): ViewContent {
    const { options, labels, differencesOnly } = this
    const columns = options.columns ?? []
    const model = buildComparisonModel(columns, options.rows ?? [], { differencesOnly, labels })
    const name = this.name(options.label, labels.table)
    const empty = !columns.length || !model.totalRows ? labels.empty : model.visibleRows ? undefined : labels.noDifferences
    return [
      !options.hideToolbar && columns.length > 0 && view('div', { class: 'comparison-table-toolbar' },
        view('p', { class: 'comparison-table-summary' }, labels.summary(model.visibleRows, model.totalRows)),
        columns.length > 1 && view('button', {
          type: 'button', class: 'comparison-table-diff-toggle', 'aria-pressed': differencesOnly, 'data-comparison-diff-toggle': true,
        }, labels.differencesOnly)),
      // Focusable, so a keyboard can scroll a table without controls.
      view('div', { class: 'comparison-table-wrapper', ...(empty === undefined && { role: 'group', tabindex: 0, ...name }) },
        empty === undefined
          ? view('table', { class: 'comparison-table-grid', ...name },
            view('thead', { class: 'comparison-table-head' }, view('tr', {},
              view('th', { scope: 'col', class: 'comparison-table-th comparison-table-feature-col', key: 'feature' }, labels.featureColumn),
              columns.map(column => this.columnHeader(column)))),
            model.groups.map(group => this.group(group, columns, labels)))
          : view('p', { class: 'comparison-table-empty' }, empty)),
      view('p', { class: 'comparison-table-status', role: 'status', 'aria-live': 'polite' }, this.status),
    ]
  }

  private highlighted(column: ComparisonColumn): boolean {
    const { highlightedColumn } = this.options
    return highlightedColumn ? highlightedColumn === column.key : Boolean(column.highlighted)
  }

  private columnHeader(column: ComparisonColumn): ViewElement {
    return view('th', {
      key: `column-${column.key}`,
      scope: 'col',
      // Without a short form, every cell would be announced with the price, the text, and the button.
      abbr: column.label,
      class: 'comparison-table-th',
      'data-column-key': column.key,
      'data-highlighted': this.highlighted(column),
    }, view('div', { class: 'comparison-table-col-header' },
      view('div', { class: 'comparison-table-col-title-row' },
        view('span', { class: 'comparison-table-col-title' }, column.label),
        column.badge && view('span', { class: 'comparison-table-badge' }, column.badge)),
      column.price && view('span', { class: 'comparison-table-price' }, column.price),
      column.subtitle && view('span', { class: 'comparison-table-subtitle' }, column.subtitle),
      column.actionLabel && view('button', {
        type: 'button', class: 'comparison-table-cta', disabled: Boolean(column.disabled), 'data-comparison-action': column.key,
      }, column.actionLabel)))
  }

  private group({ name, rows }: ComparisonGroupView, columns: readonly ComparisonColumn[], labels: ComparisonTableLabels): ViewElement {
    const { collapsibleGroups } = this.options
    const open = name === undefined || !collapsibleGroups || !this.collapsedGroups.has(name)
    return view('tbody', { class: 'comparison-table-body', key: name === undefined ? 'rows' : `group-${name}` },
      name !== undefined && view('tr', { class: 'comparison-table-group-row' },
        view('th', { scope: 'rowgroup', colspan: columns.length + 1, class: 'comparison-table-group-cell' },
          collapsibleGroups
            ? view('button', {
              type: 'button', class: 'comparison-table-group-toggle', 'aria-expanded': open, 'aria-label': labels.toggleGroup(name, open), 'data-comparison-group': name,
            }, `${open ? '−' : '+'} ${name}`)
            : name)),
      open && rows.map(({ row, cells, differs }) =>
        view('tr', { key: `row-${row.key}`, class: 'comparison-table-row', 'data-row-key': row.key, 'data-differs': differs },
          view('th', { scope: 'row', class: 'comparison-table-feature-cell' },
            view('span', { class: 'comparison-table-feature-name' }, row.label),
            row.description && view('span', { class: 'comparison-table-feature-desc' }, row.description)),
          cells.map((cell, index) => this.cell(cell, columns[index]!, labels)))))
  }

  private cell(cell: NormalizedComparisonCell, column: ComparisonColumn, labels: ComparisonTableLabels): ViewElement {
    const missing = cell.text === NO_VALUE
    const status = statusName(cell.status, labels)
    return view('td', { key: column.key, class: 'comparison-table-cell', 'data-status': cell.status, 'data-highlighted': this.highlighted(column) },
      view('span', { class: 'comparison-table-value' },
        cell.symbol && view('span', { class: 'comparison-table-symbol', 'aria-hidden': 'true' }, cell.symbol),
        view('span', { class: 'comparison-table-text', 'aria-hidden': missing ? 'true' : undefined }, cell.text),
        // The symbol is not read, so a cell with its own text also says what the symbol means.
        (missing || status && status !== cell.text) && view('span', { class: 'comparison-table-sr' }, missing ? labels.notSpecified : `(${status})`)),
      cell.note && view('span', { class: 'comparison-table-note' }, cell.note))
  }
}
