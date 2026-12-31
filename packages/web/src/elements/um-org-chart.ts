import { OrgChartController } from '@umstack/core'
import type { OrgChartLabels, OrgChartNode, OrgChartOptions } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/org-chart'

export type { OrgChartLabels, OrgChartNode, OrgChartOptions, OrgChartOrientation, OrgChartSelectionMode } from '@umstack/core'

function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try { return JSON.parse(raw) as T } catch { return fallback }
}

/** Interactive organization chart custom element (`<um-org-chart>`). */
export class UmOrgChart extends HTMLElement {
  static observedAttributes = [
    'items', 'label', 'aria-labelledby', 'orientation', 'selection-mode',
    'selected-keys', 'default-selected-keys', 'expanded-keys', 'default-expanded-keys',
    'searchable', 'hide-toolbar', 'disabled',
  ]

  private _items: readonly OrgChartNode[] = []
  private _selectedKeys: Iterable<string> | undefined
  private _defaultSelectedKeys: Iterable<string> | undefined
  private _expandedKeys: Iterable<string> | undefined
  private _defaultExpandedKeys: Iterable<string> | undefined
  private _labels: Partial<OrgChartLabels> | undefined
  private stopI18n: (() => void) | undefined
  private root: HTMLElement | undefined
  private controller: OrgChartController | undefined

  get items(): readonly OrgChartNode[] { return this._items }
  set items(value: readonly OrgChartNode[]) { this._items = Array.isArray(value) ? value : []; this.patch() }
  get selectedKeys(): Iterable<string> | undefined { return this._selectedKeys }
  set selectedKeys(value: Iterable<string> | undefined) { this._selectedKeys = value; this.patch() }
  get defaultSelectedKeys(): Iterable<string> | undefined { return this._defaultSelectedKeys }
  set defaultSelectedKeys(value: Iterable<string> | undefined) { this._defaultSelectedKeys = value; this.patch() }
  get expandedKeys(): Iterable<string> | undefined { return this._expandedKeys }
  set expandedKeys(value: Iterable<string> | undefined) { this._expandedKeys = value; this.patch() }
  get defaultExpandedKeys(): Iterable<string> | undefined { return this._defaultExpandedKeys }
  set defaultExpandedKeys(value: Iterable<string> | undefined) { this._defaultExpandedKeys = value; this.patch() }
  get labels(): Partial<OrgChartLabels> | undefined { return this._labels }
  set labels(value: Partial<OrgChartLabels> | undefined) { this._labels = value; this.patch() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['items', 'selectedKeys', 'defaultSelectedKeys', 'expandedKeys', 'defaultExpandedKeys', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = document.createElement('section')
      this.root.className = 'org-chart'
      this.append(this.root)
      this.controller = new OrgChartController(this.root, () => this.options())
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
    if (name === 'items') this._items = parseJson<OrgChartNode[]>(value, [])
    else if (name === 'selected-keys') this._selectedKeys = value === null ? undefined : parseJson<string[]>(value, [])
    else if (name === 'default-selected-keys') this._defaultSelectedKeys = value === null ? undefined : parseJson<string[]>(value, [])
    else if (name === 'expanded-keys') this._expandedKeys = value === null ? undefined : parseJson<string[]>(value, [])
    else if (name === 'default-expanded-keys') this._defaultExpandedKeys = value === null ? undefined : parseJson<string[]>(value, [])
    this.patch()
  }

  private options(): OrgChartOptions {
    const orientation = this.getAttribute('orientation')
    const selectionMode = this.getAttribute('selection-mode')
    return {
      items: this._items,
      label: this.getAttribute('label') ?? undefined,
      orientation: orientation === 'horizontal' ? 'horizontal' : 'vertical',
      selectionMode: selectionMode === 'none' || selectionMode === 'multiple' ? selectionMode : 'single',
      selectedKeys: this._selectedKeys,
      defaultSelectedKeys: this._defaultSelectedKeys,
      expandedKeys: this._expandedKeys,
      defaultExpandedKeys: this._defaultExpandedKeys,
      searchable: this.hasAttribute('searchable'),
      hideToolbar: this.hasAttribute('hide-toolbar'),
      disabled: this.hasAttribute('disabled'),
      labels: this._labels,
      i18n: getElementI18n(this),
      onSelectionChange: keys => this.emit('um-selection-change', { keys }),
      onExpandedChange: keys => this.emit('um-expanded-change', { keys }),
      onAction: node => this.emit('um-action', { node }),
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
