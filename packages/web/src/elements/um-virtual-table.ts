import { VirtualTableController } from '@umstack/core'
import type { VirtualTableColumn, VirtualTableLabels, VirtualTableOptions, VirtualTableRow, VirtualTableSelectionMode, VirtualTableSort } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/virtual-table'

export type { VirtualTableColumn, VirtualTableLabels, VirtualTableOptions, VirtualTableRange, VirtualTableRow, VirtualTableSelectionMode, VirtualTableSort } from '@umstack/core'

function parseList<T>(raw: string | null): T[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed as T[] : []
  } catch {
    return []
  }
}

const SELECTION_MODES = new Set<string | null>(['none', 'single', 'multiple'])

/** Table that keeps only the rows in view in the page (`<um-virtual-table>`). Set `row-actions` to offer `um-row-action`. */
export class UmVirtualTable extends HTMLElement {
  static observedAttributes = [
    'columns', 'rows', 'row-count', 'row-key', 'row-height', 'max-height', 'manual-sort', 'selection-mode', 'sticky-first-column',
    'striped', 'compact', 'loading', 'row-actions', 'locale', 'label', 'aria-labelledby',
  ]

  private _columns: readonly VirtualTableColumn[] = []
  private _rows: readonly (VirtualTableRow | undefined)[] = []
  private _rowKey: string | ((row: VirtualTableRow) => string) | undefined
  private _sort: VirtualTableSort | null | undefined
  private _defaultSort: VirtualTableSort | null | undefined
  private _selectedKeys: Iterable<string> | undefined
  private _defaultSelectedKeys: Iterable<string> | undefined
  private _disabledKeys: Iterable<string> | undefined
  private _labels: Partial<VirtualTableLabels> | undefined
  private stopI18n: (() => void) | undefined
  private root: HTMLElement | undefined
  private controller: VirtualTableController | undefined

  get columns(): readonly VirtualTableColumn[] { return this._columns }
  set columns(value: readonly VirtualTableColumn[]) { this._columns = Array.isArray(value) ? value : []; this.patch() }
  /** Assign a new list when values change. */
  get rows(): readonly (VirtualTableRow | undefined)[] { return this._rows }
  set rows(value: readonly (VirtualTableRow | undefined)[]) { this._rows = Array.isArray(value) ? value : []; this.patch() }
  get rowKey() { return this._rowKey }
  set rowKey(value: string | ((row: VirtualTableRow) => string) | undefined) { this._rowKey = value; this.patch() }
  get sort(): VirtualTableSort | null | undefined { return this._sort }
  set sort(value: VirtualTableSort | null | undefined) { this._sort = value; this.patch() }
  get defaultSort(): VirtualTableSort | null | undefined { return this._defaultSort }
  set defaultSort(value: VirtualTableSort | null | undefined) { this._defaultSort = value; this.patch() }
  get selectedKeys(): Iterable<string> | undefined { return this._selectedKeys }
  set selectedKeys(value: Iterable<string> | undefined) { this._selectedKeys = value; this.patch() }
  get defaultSelectedKeys(): Iterable<string> | undefined { return this._defaultSelectedKeys }
  set defaultSelectedKeys(value: Iterable<string> | undefined) { this._defaultSelectedKeys = value; this.patch() }
  get disabledKeys(): Iterable<string> | undefined { return this._disabledKeys }
  set disabledKeys(value: Iterable<string> | undefined) { this._disabledKeys = value; this.patch() }
  get labels(): Partial<VirtualTableLabels> | undefined { return this._labels }
  set labels(value: Partial<VirtualTableLabels> | undefined) { this._labels = value; this.patch() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['columns', 'rows', 'rowKey', 'sort', 'defaultSort', 'selectedKeys', 'defaultSelectedKeys', 'disabledKeys', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = document.createElement('section')
      this.root.className = 'table-root virtual-table'
      this.append(this.root)
      this.controller = new VirtualTableController(this.root, () => this.options())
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
    if (name === 'columns') this._columns = parseList<VirtualTableColumn>(value)
    else if (name === 'rows') this._rows = parseList<VirtualTableRow>(value)
    else if (name === 'row-key') this._rowKey = value ?? undefined
    this.patch()
  }

  private numberAttr(name: string): number | undefined {
    const raw = this.getAttribute(name)?.trim()
    const value = Number(raw)
    return raw && Number.isFinite(value) ? value : undefined
  }

  private options(): VirtualTableOptions {
    const mode = this.getAttribute('selection-mode')
    const flag = (name: string) => this.hasAttribute(name) && this.getAttribute(name) !== 'false'
    return {
      columns: this._columns,
      rows: this._rows,
      rowCount: this.numberAttr('row-count'),
      rowKey: this._rowKey,
      rowHeight: this.numberAttr('row-height'),
      maxHeight: this.numberAttr('max-height'),
      sort: this._sort,
      defaultSort: this._defaultSort,
      manualSort: this.hasAttribute('manual-sort') ? flag('manual-sort') : undefined,
      selectionMode: SELECTION_MODES.has(mode) ? mode as VirtualTableSelectionMode : undefined,
      selectedKeys: this._selectedKeys,
      defaultSelectedKeys: this._defaultSelectedKeys,
      disabledKeys: this._disabledKeys,
      stickyFirstColumn: flag('sticky-first-column'),
      striped: flag('striped'),
      compact: flag('compact'),
      loading: flag('loading'),
      rowActions: flag('row-actions'),
      locale: this.getAttribute('locale') || undefined,
      label: this.getAttribute('label') ?? undefined,
      labels: this._labels,
      i18n: getElementI18n(this),
      onSortChange: sort => this.emit('um-sort-change', { sort }),
      onSelectionChange: keys => this.emit('um-selection-change', { keys }),
      onRowAction: (key, row) => this.emit('um-row-action', { key, row }),
      onRangeChange: range => this.emit('um-range-change', range),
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
