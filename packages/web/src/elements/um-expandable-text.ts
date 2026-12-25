import { ExpandableTextController } from '@umstack/core'
import type { ExpandableTextLabels, ExpandableTextOptions } from '@umstack/core'
import { takeContent } from './text-content.js'
import '@umstack/core/css/expandable-text'

export type { ExpandableTextLabels, ExpandableTextOptions } from '@umstack/core'

/**
 * Long plain text with a native "Show more / Show less" button.
 * Fires `um-expanded-change` with `{ expanded }`.
 *
 * A page from a server can have the text as text inside the element, so that it is there without scripts.
 */
export class UmExpandableText extends HTMLElement {
  static observedAttributes = [
    'text', 'lines', 'max-chars', 'expanded', 'default-expanded', 'label',
  ]

  private _text: string | undefined
  private _labels: Partial<ExpandableTextLabels> | undefined
  /** Text inside the element, used when nothing else sets the text. */
  private authored: string | undefined
  private root: HTMLElement | undefined
  private controller: ExpandableTextController | undefined

  get text(): string { return this._text ?? this.getAttribute('text') ?? this.authored ?? '' }
  set text(next: string) { this._text = next; this.patch() }

  get labels(): Partial<ExpandableTextLabels> | undefined { return this._labels }
  set labels(next: Partial<ExpandableTextLabels> | undefined) { this._labels = next; this.patch() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['text', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      const content = takeContent(this, 'div', 'expandable-text')
      this.root = content.root
      this.authored = content.text
      this.controller = new ExpandableTextController(this.root, () => this.options())
    }
    this.patch()
    this.controller!.connect()
  }

  disconnectedCallback() { this.controller?.disconnect() }

  attributeChangedCallback(name: string, _prev: string | null, value: string | null) {
    if (name === 'text') this._text = value ?? ''
    this.patch()
  }

  private num(name: string): number | undefined {
    const raw = this.getAttribute(name)?.trim()
    if (!raw) return undefined
    const n = Number(raw)
    return Number.isNaN(n) ? undefined : n
  }

  private optBool(name: string): boolean | undefined {
    if (!this.hasAttribute(name)) return undefined
    return this.getAttribute(name)?.toLowerCase() !== 'false'
  }

  private options(): ExpandableTextOptions {
    return {
      text: this.text,
      lines: this.num('lines'),
      maxChars: this.num('max-chars'),
      expanded: this.optBool('expanded'),
      defaultExpanded: this.optBool('default-expanded'),
      label: this.getAttribute('label') ?? undefined,
      labels: this._labels,
      onExpandedChange: expanded => {
        this.dispatchEvent(new CustomEvent('um-expanded-change', { detail: { expanded }, bubbles: true, composed: true }))
      },
    }
  }

  private patch() {
    if (!this.root) return
    this.controller?.sync()
  }
}
