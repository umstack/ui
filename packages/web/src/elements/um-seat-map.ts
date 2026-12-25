import { SeatMapController } from '@umstack/core'
import type { SeatMapItem, SeatMapLabels, SeatMapOptions, SeatMapZone } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/seat-map'

export type { SeatMapItem, SeatMapLabels, SeatMapMode, SeatMapOptions, SeatMapSelectionMode, SeatMapZone, SeatStatus } from '@umstack/core'

function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try { return JSON.parse(raw) as T } catch { return fallback }
}

/** Interactive seat map and 2D floor plan custom element (`<um-seat-map>`). */
export class UmSeatMap extends HTMLElement {
  static observedAttributes = [
    'items', 'zones', 'mode', 'label', 'aria-labelledby', 'stage-label',
    'selection-mode', 'selected-ids', 'default-selected-ids', 'max-selected',
    'name', 'required', 'disabled', 'read-only', 'error-message', 'show-legend', 'show-zoom',
  ]

  private _items: readonly SeatMapItem[] = []
  private _zones: readonly SeatMapZone[] | undefined
  private _selectedIds: Iterable<string> | undefined
  private _defaultSelectedIds: Iterable<string> | undefined
  private _labels: Partial<SeatMapLabels> | undefined
  private stopI18n: (() => void) | undefined
  private root: HTMLElement | undefined
  private controller: SeatMapController | undefined

  get items(): readonly SeatMapItem[] { return this._items }
  set items(value: readonly SeatMapItem[]) { this._items = Array.isArray(value) ? value : []; this.patch() }
  get zones(): readonly SeatMapZone[] | undefined { return this._zones }
  set zones(value: readonly SeatMapZone[] | undefined) { this._zones = value; this.patch() }
  get selectedIds(): Iterable<string> | undefined { return this._selectedIds }
  set selectedIds(value: Iterable<string> | undefined) { this._selectedIds = value; this.patch() }
  get defaultSelectedIds(): Iterable<string> | undefined { return this._defaultSelectedIds }
  set defaultSelectedIds(value: Iterable<string> | undefined) { this._defaultSelectedIds = value; this.patch() }
  get labels(): Partial<SeatMapLabels> | undefined { return this._labels }
  set labels(value: Partial<SeatMapLabels> | undefined) { this._labels = value; this.patch() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['items', 'zones', 'selectedIds', 'defaultSelectedIds', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = document.createElement('section')
      this.root.className = 'seat-map'
      this.append(this.root)
      this.controller = new SeatMapController(this.root, () => this.options())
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
    if (name === 'items') this._items = parseJson<SeatMapItem[]>(value, [])
    else if (name === 'zones') this._zones = value === null ? undefined : parseJson<SeatMapZone[]>(value, [])
    else if (name === 'selected-ids') this._selectedIds = value === null ? undefined : parseJson<string[]>(value, [])
    else if (name === 'default-selected-ids') this._defaultSelectedIds = value === null ? undefined : parseJson<string[]>(value, [])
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

  private options(): SeatMapOptions {
    const mode = this.getAttribute('mode')
    const selectionMode = this.getAttribute('selection-mode')
    return {
      items: this._items,
      zones: this._zones,
      mode: mode === 'floor-plan' ? 'floor-plan' : 'seats',
      label: this.getAttribute('label') ?? undefined,
      stageLabel: this.getAttribute('stage-label') ?? undefined,
      selectionMode: selectionMode === 'single' || selectionMode === 'none' ? selectionMode : 'multiple',
      selectedIds: this._selectedIds,
      defaultSelectedIds: this._defaultSelectedIds,
      maxSelected: this.numberAttr('max-selected'),
      name: this.getAttribute('name') ?? undefined,
      required: this.hasAttribute('required'),
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('read-only'),
      errorMessage: this.getAttribute('error-message') ?? undefined,
      showLegend: this.boolAttr('show-legend', true),
      showZoom: this.boolAttr('show-zoom', true),
      labels: this._labels,
      i18n: getElementI18n(this),
      onSelectionChange: (ids, items) => this.emit('um-selection-change', { ids, items }),
      onItemAction: item => this.emit('um-item-action', { item }),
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
