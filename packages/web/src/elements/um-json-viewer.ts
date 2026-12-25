import { JsonViewerController } from '@umstack/core'
import type { JsonViewerLabels, JsonViewerOptions } from '@umstack/core'
import { takeContent } from './text-content.js'
import '@umstack/core/css/json-viewer'

export type { JsonTreeNode, JsonValueKind, JsonViewerLabels, JsonViewerOptions } from '@umstack/core'

/**
 * Collapsible JSON tree viewer. Accepts JS values via `.value` property or raw JSON strings via `source` / `value` attribute.
 * Fires `um-expanded-paths-change` with `{ expandedPaths }` and `um-copy` with `{ json }`.
 *
 * A page from a server can have the JSON as text inside the element, so that it is there without scripts.
 */
export class UmJsonViewer extends HTMLElement {
  static observedAttributes = [
    'source', 'value', 'label', 'aria-labelledby', 'default-expand-depth',
    'searchable', 'copyable', 'root-name', 'sort-keys', 'max-nodes',
  ]

  private _value: unknown = undefined
  private _hasJsValue = false
  private _expandedPaths: readonly string[] | undefined
  private _defaultExpandedPaths: readonly string[] | undefined
  private _labels: Partial<JsonViewerLabels> | undefined
  /** Text inside the element, used when nothing else sets the JSON. */
  private authored: string | undefined
  private root: HTMLElement | undefined
  private controller: JsonViewerController | undefined

  get value(): unknown { return this._value }
  set value(next: unknown) { this._value = next; this._hasJsValue = true; this.patch() }

  get source(): string | undefined { return this.getAttribute('source') ?? undefined }
  set source(next: string | undefined) {
    if (next === undefined) this.removeAttribute('source')
    else this.setAttribute('source', next)
  }

  get expandedPaths(): readonly string[] | undefined { return this._expandedPaths }
  set expandedPaths(next: readonly string[] | undefined) { this._expandedPaths = next; this.patch() }

  get defaultExpandedPaths(): readonly string[] | undefined { return this._defaultExpandedPaths }
  set defaultExpandedPaths(next: readonly string[] | undefined) { this._defaultExpandedPaths = next; this.patch() }

  get labels(): Partial<JsonViewerLabels> | undefined { return this._labels }
  set labels(next: Partial<JsonViewerLabels> | undefined) { this._labels = next; this.patch() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['value', 'expandedPaths', 'defaultExpandedPaths', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      const content = takeContent(this, 'section', 'json-viewer')
      this.root = content.root
      this.authored = content.text
      this.controller = new JsonViewerController(this.root, () => this.options())
    }
    this.patch()
    this.controller!.connect()
  }

  disconnectedCallback() { this.controller?.disconnect() }

  attributeChangedCallback() { this.patch() }

  private num(name: string): number | undefined {
    const raw = this.getAttribute(name)?.trim()
    if (!raw) return undefined
    const n = Number(raw)
    return Number.isNaN(n) ? undefined : n
  }

  private boolAttr(name: string, fallback: boolean): boolean {
    if (!this.hasAttribute(name)) return fallback
    const raw = this.getAttribute(name)?.toLowerCase()
    return raw !== 'false'
  }

  private options(): JsonViewerOptions {
    const sourceAttr = this.getAttribute('source')
    const valueAttr = this.getAttribute('value')
    const resolvedSource = sourceAttr ?? (this._hasJsValue ? undefined : valueAttr ?? this.authored)
    return {
      value: this._value,
      ...(resolvedSource !== undefined ? { source: resolvedSource } : {}),
      label: this.getAttribute('label') ?? undefined,
      defaultExpandDepth: this.num('default-expand-depth'),
      expandedPaths: this._expandedPaths,
      defaultExpandedPaths: this._defaultExpandedPaths,
      searchable: this.boolAttr('searchable', true),
      copyable: this.boolAttr('copyable', true),
      rootName: this.getAttribute('root-name') ?? undefined,
      sortKeys: this.hasAttribute('sort-keys') && this.getAttribute('sort-keys') !== 'false',
      maxNodes: this.num('max-nodes'),
      labels: this._labels,
      onExpandedPathsChange: expandedPaths => { this.emit('um-expanded-paths-change', { expandedPaths }) },
      onCopy: json => { this.emit('um-copy', { json }) },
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
