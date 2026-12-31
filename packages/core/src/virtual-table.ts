import { catalogOrder } from './catalog-picker.js'
import { ContentController, eventElement } from './content-controller.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { computePivotWindow } from './pivot-table.js'
import { RowSelection } from './row-selection.js'
import { safeLink } from './safe-link.js'
import { h } from './view.js'
import type { ViewContent, ViewElement } from './view.js'

/** One record. Interfaces of an application fit here without an index signature. */
export type VirtualTableRow = Readonly<Record<string, any>>
export type VirtualTableSelectionMode = 'none' | 'single' | 'multiple'

export interface VirtualTableSort {
  /** Key of the sorted column. */
  key: string
  direction: 'asc' | 'desc'
}

/** Rows that are in the page now. `end` is the first one after them. */
export interface VirtualTableRange {
  start: number
  end: number
}

export interface VirtualTableColumn {
  /** Field of the record, and the identity of the column. */
  key: string
  label: string
  /** In pixels. Columns without a width share the rest. */
  width?: number
  align?: 'start' | 'center' | 'end'
  sortable?: boolean
  /** Text of a cell. Without it numbers and dates follow the language of the page. */
  format?: (value: unknown, row: VirtualTableRow) => string
  /** Address of a link around the text. Only http, https, and relative addresses become a link. */
  href?: (row: VirtualTableRow) => string | undefined
  /** Other content than text, such as a chip, made with `h()` of `@umstack/core`. Set `format` too: it names the row. */
  render?: (row: VirtualTableRow, index: number) => ViewContent
}

export interface VirtualTableLabels {
  table: string
  empty: string
  loading: string
  /** Stands in for a row that has not arrived yet. */
  loadingRow: string
  /** Header of the checkboxes when they cannot be ticked all at once. */
  selection: string
  selectAll: string
  selectRow: (row: string) => string
  /** Spoken after a change of the selection. */
  selected: (count: number) => string
  sortedAnnouncement: (column: string, direction: 'asc' | 'desc') => string
}

export interface VirtualTableOptions {
  /** The first column names each row. */
  columns: readonly VirtualTableColumn[]
  /** Pass a new list when values change. A missing entry is a row that has not arrived yet. */
  rows: readonly (VirtualTableRow | undefined)[]
  /** Number of all rows, also of those that have not arrived yet. Defaults to the length of `rows`. */
  rowCount?: number
  /** Field with the identity of a row, or a function that reads it. Defaults to `id`. */
  rowKey?: string | ((row: VirtualTableRow) => string)
  /** In pixels. Every row has the same height and one line of text. Defaults to 40, the least is 24. */
  rowHeight?: number
  /** Height of the scroll area in pixels. Defaults to 480. */
  maxHeight?: number
  sort?: VirtualTableSort | null
  defaultSort?: VirtualTableSort | null
  /** The owner sorts the rows, for example on a server. Defaults to true when `rowCount` is set. */
  manualSort?: boolean
  selectionMode?: VirtualTableSelectionMode
  selectedKeys?: Iterable<string>
  defaultSelectedKeys?: Iterable<string>
  disabledKeys?: Iterable<string>
  /** Keeps the first column in view while the table scrolls sideways. */
  stickyFirstColumn?: boolean
  striped?: boolean
  compact?: boolean
  loading?: boolean
  /** Makes the name of each row a button for `onRowAction`. Defaults to true when there is an `onRowAction` callback. */
  rowActions?: boolean
  /** Language of sorting, numbers, and dates. Defaults to the language of the localization provider or the page. */
  locale?: string
  label?: string
  labels?: Partial<VirtualTableLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
  onSortChange?: (sort: VirtualTableSort) => void
  onSelectionChange?: (keys: string[]) => void
  onRowAction?: (key: string, row: VirtualTableRow) => void
  /** Asks for rows. Called when other rows come into the page, also the first time. */
  onRangeChange?: (range: VirtualTableRange) => void
}

const virtualTableLabels = /* @__PURE__ */ labelTable<VirtualTableLabels>(({ t }) => ({
  table: t('virtualTable.table', 'Table'),
  empty: t('virtualTable.empty', 'No rows to show'),
  loading: t('virtualTable.loading', 'Loading rows…'),
  loadingRow: t('virtualTable.loadingRow', 'Loading…'),
  selection: t('virtualTable.selection', 'Selection'),
  selectAll: t('virtualTable.selectAll', 'Select all rows'),
  selectRow: row => t('virtualTable.selectRow', 'Select {row}', { row }),
  selected: count => t('virtualTable.selected', { one: '{count} row selected', other: '{count} rows selected' }, { count }),
  sortedAnnouncement: (column, direction) => (direction === 'asc'
    ? t('virtualTable.sortedAscending', 'Sorted by {column}, ascending', { column })
    : t('virtualTable.sortedDescending', 'Sorted by {column}, descending', { column })),
}))

const isMissing = (value: unknown) => value === undefined || value === null || value === '' || Number.isNaN(value)
const isNumeric = (value: unknown) => typeof value === 'number' || typeof value === 'bigint' || typeof value === 'boolean' || value instanceof Date

/** Positions of the rows in sorted order. Rows without a value are last in both directions, and equal rows keep their order. */
export function sortVirtualRows(
  rows: readonly (VirtualTableRow | undefined)[],
  { key, direction }: VirtualTableSort,
  locale = 'en',
): number[] {
  const text = catalogOrder(locale)
  const sign = direction === 'asc' ? 1 : -1
  const present: number[] = []
  const missing: number[] = []
  rows.forEach((row, index) => (isMissing(row?.[key]) ? missing : present).push(index))
  present.sort((a, b) => {
    const left: unknown = rows[a]![key]
    const right: unknown = rows[b]![key]
    return sign * (isNumeric(left) && isNumeric(right) ? Number(left) - Number(right) : text(String(left), String(right))) || a - b
  })
  return present.concat(missing)
}

const DEFAULT_COLUMN = 160
const SELECTION_COLUMN = 48

/** A table that keeps only the rows in view in the page, so that it stays fast with a hundred thousand of them. */
export class VirtualTableController extends ContentController<VirtualTableOptions> {
  private ownSort: VirtualTableSort | null | undefined
  private scrollTop = 0
  private order: readonly number[] | undefined
  /** What `order` was computed from. Scrolling must not sort all rows again. */
  private orderInputs: readonly unknown[] = []
  private selection: RowSelection | undefined
  private selectionInputs: readonly unknown[] = []
  private range: VirtualTableRange = { start: 0, end: 0 }
  private reported: VirtualTableRange | undefined
  private format: { locale: string; number: Intl.NumberFormat; date: Intl.DateTimeFormat } | undefined

  private get labels() { return virtualTableLabels(this.options.labels, this.options.i18n) }
  private get locale(): string { return this.options.locale ?? this.options.i18n?.locale ?? 'en' }
  private get count(): number { return Math.max(this.options.rowCount ?? 0, this.options.rows?.length ?? 0) }
  private get isManual(): boolean { return this.options.manualSort ?? this.options.rowCount !== undefined }
  private get sort(): VirtualTableSort | null {
    const { sort } = this.options
    return (sort === undefined ? this.ownSort : sort) ?? null
  }
  private get wrapper() { return this.find<HTMLElement>('virtual-table-scroll') }

  protected override adopt() { this.scrollTop = this.wrapper?.scrollTop ?? 0 }

  protected listen(root: HTMLElement, signal: AbortSignal) {
    root.addEventListener('click', event => this.click(event), { signal })
    // `scroll` does not bubble.
    root.addEventListener('scroll', event => {
      const { wrapper } = this
      if (!wrapper || event.target !== wrapper || wrapper.scrollTop === this.scrollTop) return
      this.scrollTop = wrapper.scrollTop
      const { start, end } = this.window()
      if (start !== this.range.start || end !== this.range.end) this.render()
    }, { capture: true, passive: true, signal })
  }

  private keyOf(index: number): string {
    const row = this.options.rows[index]
    // No key of an application looks like this one.
    if (!row) return `\0${index}`
    const { rowKey = 'id' } = this.options
    return String(typeof rowKey === 'function' ? rowKey(row) : row[rowKey] ?? index)
  }

  /** Position in `rows` of the row at a place of the table. */
  private indexAt(position: number): number { return this.order?.[position] ?? position }

  protected override prepare() {
    const { options, locale } = this
    if (this.ownSort === undefined) this.ownSort = options.defaultSort ?? null
    const { sort } = this
    const { rows = [] } = options
    const orderInputs = [rows, rows.length, this.isManual, sort?.key, sort?.direction, locale]
    if (!this.orderInputs.length || orderInputs.some((input, index) => input !== this.orderInputs[index])) {
      this.orderInputs = orderInputs
      this.order = sort && !this.isManual ? sortVirtualRows(rows, sort, locale) : undefined
      this.selectionInputs = []
    }
    this.prepareSelection(rows)
    this.range = this.window()
  }

  private prepareSelection(rows: readonly (VirtualTableRow | undefined)[]) {
    const { selectionMode = 'none', selectedKeys, defaultSelectedKeys, disabledKeys, rowKey } = this.options
    if (selectionMode === 'none') return
    const inputs = [this.order, rows, rowKey, selectedKeys, disabledKeys]
    if (this.selection && this.selectionInputs.length && inputs.every((input, index) => input === this.selectionInputs[index])) return
    this.selectionInputs = inputs
    const keys: string[] = []
    for (let position = 0; position < rows.length; position++) {
      const index = this.indexAt(position)
      if (rows[index]) keys.push(this.keyOf(index))
    }
    const options = {
      keys, selectedKeys, defaultSelectedKeys, disabledKeys,
      // A row that has not arrived yet can be selected.
      preserveHiddenSelection: true,
      onSelectionChange: (next: string[]) => {
        this.announceOnce(() => this.selection!.snapshot.selectedCount === next.length, this.labels.selected(next.length))
        this.options.onSelectionChange?.(next)
      },
    }
    if (this.selection) this.selection.sync(options)
    else this.selection = new RowSelection(options)
  }

  private get rowHeight(): number { return Math.max(24, this.options.rowHeight ?? 40) }
  private get maxHeight(): number { return Math.max(120, this.options.maxHeight ?? 480) }
  private window() {
    return computePivotWindow(this.count, this.scrollTop, this.wrapper?.clientHeight || this.maxHeight, this.rowHeight)
  }

  /** The focused row can scroll out of the page. Focus on the table keeps the arrow keys scrolling. */
  protected override fallbackFocus(): null {
    this.wrapper?.focus({ preventScroll: true })
    return null
  }

  protected override updated() {
    // A press makes the browser forget the attribute.
    const snapshot = this.selection?.snapshot
    for (const box of this.root!.querySelectorAll<HTMLInputElement>('.virtual-table-check')) {
      const key = box.dataset.tableSelect
      box.checked = key === undefined ? Boolean(snapshot?.isAllSelected) : Boolean(snapshot?.selectedSet.has(key))
      box.indeterminate = key === undefined && Boolean(snapshot?.isIndeterminate)
    }
    const { start, end } = this.range
    if (end === 0 || start === this.reported?.start && end === this.reported.end) return
    this.reported = { start, end }
    this.options.onRangeChange?.({ start, end })
  }

  private click(event: MouseEvent) {
    const { options, labels } = this
    const sortKey = eventElement(event, 'data-table-sort')?.dataset.tableSort
    if (sortKey !== undefined) {
      const { sort } = this
      const next: VirtualTableSort = { key: sortKey, direction: sort?.key === sortKey && sort.direction === 'asc' ? 'desc' : 'asc' }
      if (options.sort === undefined) this.ownSort = next
      const column = options.columns.find(({ key }) => key === sortKey)?.label ?? sortKey
      this.announceOnce(() => this.sort?.key === next.key && this.sort.direction === next.direction, labels.sortedAnnouncement(column, next.direction))
      options.onSortChange?.(next)
      this.render()
      return
    }
    const box = event.target instanceof Element ? event.target.closest<HTMLInputElement>('.virtual-table-check') : null
    if (box && this.selection) {
      const key = box.dataset.tableSelect
      if (key === undefined) this.selection.toggleAll()
      else if (options.selectionMode === 'multiple') this.selection.toggle(key, { shiftKey: event.shiftKey })
      else this.selection.setSelectedKeys(this.selection.isSelected(key) ? [] : [key])
      this.render()
      return
    }
    const action = eventElement(event, 'data-table-action')?.dataset.tableAction
    if (action === undefined) return
    const row = options.rows[Number(action)]
    if (row) options.onRowAction?.(this.keyOf(Number(action)), row)
  }

  private text(column: VirtualTableColumn, row: VirtualTableRow): string {
    const value: unknown = row[column.key]
    if (column.format) return column.format(value, row)
    if (isMissing(value)) return ''
    const { locale } = this
    if (this.format?.locale !== locale) {
      this.format = { locale, number: new Intl.NumberFormat(locale), date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }) }
    }
    if (typeof value === 'number' || typeof value === 'bigint') return this.format.number.format(value)
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : this.format.date.format(value)
    return String(value)
  }

  protected override rootAttributes() {
    const { label, striped, compact } = this.options
    return { ...this.rootName(label, this.labels.table), 'data-striped': striped ? 'true' : undefined, 'data-compact': compact ? 'true' : undefined }
  }

  protected content(): ViewContent {
    const { options, labels, count } = this
    const name = this.name(options.label, labels.table)
    return [
      // Focusable, so a keyboard can scroll a table without controls.
      h('div', {
        class: 'table-wrapper virtual-table-scroll',
        style: { 'max-block-size': `${this.maxHeight}px` },
        'aria-busy': options.loading ? true : undefined,
        ...(count > 0 && { role: 'group', tabindex: 0, ...name }),
      }, count > 0 ? this.table(name) : h('p', { class: 'table-empty virtual-table-empty' }, options.loading ? labels.loading : labels.empty)),
      this.statusView('virtual-table-status'),
    ]
  }

  private table(name: Record<string, string>): ViewElement {
    const { options, labels, count, sort, rowHeight, selection, range } = this
    const { columns, selectionMode = 'none', stickyFirstColumn } = options
    const isSelectable = selectionMode !== 'none' && selection !== undefined
    const snapshot = isSelectable ? selection.snapshot : undefined
    const hasActions = options.rowActions ?? Boolean(options.onRowAction)
    const width = columns.reduce((sum, column) => sum + (column.width ?? DEFAULT_COLUMN), isSelectable ? SELECTION_COLUMN : 0)
    const isWhole = options.rows.length === count && !options.rows.includes(undefined)
    const pinned = (index: number) => stickyFirstColumn && index === 0 ? 'left' : undefined
    const pinOffset = (index: number) => pinned(index) && isSelectable ? { '--pin-offset': `${SELECTION_COLUMN}px` } : undefined

    const header = (column: VirtualTableColumn, index: number) => {
      const direction = sort?.key === column.key ? sort.direction : undefined
      return h('th', {
        key: `column-${column.key}`,
        scope: 'col',
        class: 'table-column-header virtual-table-header',
        'aria-sort': column.sortable ? direction ? `${direction}ending` : 'none' : undefined,
        'data-align': column.align,
        'data-pinned': pinned(index),
        'data-sortable': column.sortable,
        'data-sort-direction': direction,
        style: pinOffset(index),
      }, column.sortable
        ? h('button', { type: 'button', class: 'table-sort-button', 'data-table-sort': column.key }, column.label)
        : column.label)
    }

    const cell = (column: VirtualTableColumn, columnIndex: number, row: VirtualTableRow, index: number) => {
      const text = column.render ? undefined : this.text(column, row)
      const link = column.href && safeLink(column.href(row))
      let content: ViewContent = column.render ? column.render(row, index) : text
      if (columnIndex === 0 && hasActions) content = h('button', { type: 'button', class: 'virtual-table-action', 'data-table-action': index }, content)
      else if (link) content = h('a', { class: 'virtual-table-link', href: link.href }, content)
      return h(columnIndex === 0 ? 'th' : 'td', {
        key: `cell-${column.key}`,
        scope: columnIndex === 0 ? 'row' : undefined,
        class: 'table-cell virtual-table-cell',
        // Long text is cut to one line.
        title: text || undefined,
        'data-align': column.align,
        'data-pinned': pinned(columnIndex),
        style: pinOffset(columnIndex),
      }, content)
    }

    const row = (position: number) => {
      const index = this.indexAt(position)
      const record = options.rows[index]
      const key = this.keyOf(index)
      const isSelected = Boolean(snapshot?.selectedSet.has(key))
      const isDisabled = Boolean(record && isSelectable && selection.isDisabled(key))
      const place = {
        key: `row-${key}`,
        class: 'table-row virtual-table-row',
        'aria-rowindex': position + 2,
        style: { 'block-size': `${rowHeight}px` },
        'data-even': position % 2 === 1,
      }
      if (!record) {
        return h('tr', { ...place, 'data-loading': true },
          isSelectable && h('td', { key: 'select', class: 'table-cell virtual-table-cell virtual-table-select' }),
          h('th', { key: 'loading', scope: 'row', colspan: columns.length, class: 'table-cell virtual-table-cell' }, labels.loadingRow))
      }
      return h('tr', { ...place, 'data-row-key': key, 'data-selected': isSelected },
        isSelectable && h('td', { key: 'select', class: 'table-cell virtual-table-cell virtual-table-select', 'data-pinned': pinned(0) },
          h('input', {
            type: 'checkbox',
            class: 'virtual-table-check',
            'aria-label': labels.selectRow(columns[0] ? this.text(columns[0], record) : key),
            'data-table-select': key,
            checked: isSelected,
            disabled: isDisabled,
          })),
        columns.map((column, columnIndex) => cell(column, columnIndex, record, index)))
    }

    const { topSpacer, bottomSpacer } = this.window()
    const spacer = (key: string, size: number) => size > 0 && h('tr', { key, class: 'virtual-table-spacer', 'aria-hidden': 'true' },
      h('td', { colspan: columns.length + (isSelectable ? 1 : 0), style: { 'block-size': `${size}px` } }))

    return h('table', {
      class: 'table virtual-table-grid',
      // Otherwise the widths would change with the rows in view.
      'data-layout': 'fixed',
      style: { 'min-inline-size': `${width}px` },
      ...name,
      'aria-rowcount': count + 1,
    },
    h('colgroup', {},
      isSelectable && h('col', { key: 'select', style: { 'inline-size': `${SELECTION_COLUMN}px` } }),
      columns.map(column => h('col', { key: `col-${column.key}`, style: column.width ? { 'inline-size': `${column.width}px` } : undefined }))),
    h('thead', { class: 'table-header' }, h('tr', { 'aria-rowindex': 1 },
      isSelectable && h('th', { key: 'select', scope: 'col', class: 'table-column-header virtual-table-header virtual-table-select', 'data-pinned': pinned(0) },
        // With rows missing, "all" would be only those that have arrived.
        selectionMode === 'multiple' && isWhole
          ? h('input', { type: 'checkbox', class: 'virtual-table-check', 'aria-label': labels.selectAll, checked: snapshot!.isAllSelected })
          : h('span', { class: 'virtual-table-sr' }, labels.selection)),
      columns.map(header))),
    h('tbody', { class: 'table-body' },
      spacer('before', topSpacer),
      Array.from({ length: range.end - range.start }, (_, offset) => row(range.start + offset)),
      spacer('after', bottomSpacer)))
  }
}
