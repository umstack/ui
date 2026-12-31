import { ComparisonTableController } from '@umstack/core'
import type { ComparisonColumn, ComparisonRow, ComparisonTableLabels, ComparisonTableOptions } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/comparison-table'

export type { ComparisonCellObject, ComparisonCellStatus, ComparisonCellValue, ComparisonColumn, ComparisonRow, ComparisonTableLabels, ComparisonTableOptions } from '@umstack/core'

function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try { return JSON.parse(raw) as T } catch { return fallback }
}

/** Side-by-side plan or version comparison table custom element (`<um-comparison-table>`). */
export class UmComparisonTable extends HTMLElement {
  static observedAttributes = [
    'columns', 'rows', 'label', 'aria-labelledby', 'differences-only',
    'default-differences-only', 'highlighted-column', 'sticky-header', 'hide-toolbar', 'collapsible-groups',
  ]

  private _columns: readonly ComparisonColumn[] = []
  private _rows: readonly ComparisonRow[] = []
  private _differencesOnly: boolean | undefined
  private _labels: Partial<ComparisonTableLabels> | undefined
  private stopI18n: (() => void) | undefined
  private root: HTMLElement | undefined
  private controller: ComparisonTableController | undefined

  get columns(): readonly ComparisonColumn[] { return this._columns }
  set columns(value: readonly ComparisonColumn[]) { this._columns = Array.isArray(value) ? value : []; this.patch() }
  get rows(): readonly ComparisonRow[] { return this._rows }
  set rows(value: readonly ComparisonRow[]) { this._rows = Array.isArray(value) ? value : []; this.patch() }
  get differencesOnly(): boolean | undefined { return this._differencesOnly }
  set differencesOnly(value: boolean | undefined) { this._differencesOnly = value; this.patch() }
  get labels(): Partial<ComparisonTableLabels> | undefined { return this._labels }
  set labels(value: Partial<ComparisonTableLabels> | undefined) { this._labels = value; this.patch() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['columns', 'rows', 'differencesOnly', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = document.createElement('section')
      this.root.className = 'comparison-table'
      this.append(this.root)
      this.controller = new ComparisonTableController(this.root, () => this.options())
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
    if (name === 'columns') this._columns = parseJson<ComparisonColumn[]>(value, [])
    else if (name === 'rows') this._rows = parseJson<ComparisonRow[]>(value, [])
    else if (name === 'differences-only') this._differencesOnly = value === null ? undefined : value !== 'false'
    this.patch()
  }

  private options(): ComparisonTableOptions {
    return {
      columns: this._columns,
      rows: this._rows,
      label: this.getAttribute('label') ?? undefined,
      differencesOnly: this._differencesOnly,
      defaultDifferencesOnly: this.hasAttribute('default-differences-only'),
      highlightedColumn: this.getAttribute('highlighted-column') ?? undefined,
      stickyHeader: !this.hasAttribute('sticky-header') || this.getAttribute('sticky-header') !== 'false',
      hideToolbar: this.hasAttribute('hide-toolbar'),
      collapsibleGroups: this.hasAttribute('collapsible-groups'),
      labels: this._labels,
      i18n: getElementI18n(this),
      onDifferencesOnlyChange: differencesOnly => this.emit('um-differences-only-change', { differencesOnly }),
      onColumnAction: (columnKey, column) => this.emit('um-column-action', { columnKey, column }),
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
