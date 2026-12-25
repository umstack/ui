import { MarkdownViewerController } from '@umstack/core'
import type { MarkdownViewerLabels, MarkdownViewerOptions } from '@umstack/core'
import { takeContent } from './text-content.js'
import '@umstack/core/css/markdown-viewer'

export type { MarkdownViewerLabels, MarkdownViewerOptions } from '@umstack/core'

/**
 * Safe Markdown viewer that treats all input as untrusted, blocking raw HTML, event attributes, and unsafe URL schemes.
 *
 * A page from a server can have the Markdown as text inside the element, so that it is there without scripts.
 */
export class UmMarkdownViewer extends HTMLElement {
  static observedAttributes = [
    'content', 'label', 'aria-labelledby', 'heading-offset',
    'open-links-in-new-tab', 'allow-images', 'allow-mailto', 'allow-tel', 'max-length',
  ]

  private _content: string | undefined
  private _labels: Partial<MarkdownViewerLabels> | undefined
  /** Text inside the element, used when nothing else sets the Markdown. */
  private authored: string | undefined
  private root: HTMLElement | undefined
  private controller: MarkdownViewerController | undefined

  get content(): string { return this._content ?? this.getAttribute('content') ?? this.authored ?? '' }
  set content(next: string) { this._content = next; this.patch() }

  get labels(): Partial<MarkdownViewerLabels> | undefined { return this._labels }
  set labels(next: Partial<MarkdownViewerLabels> | undefined) { this._labels = next; this.patch() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['content', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      const content = takeContent(this, 'article', 'markdown-viewer')
      this.root = content.root
      this.authored = content.text
      this.controller = new MarkdownViewerController(this.root, () => this.options())
    }
    this.patch()
    this.controller!.connect()
  }

  disconnectedCallback() { this.controller?.disconnect() }

  attributeChangedCallback(name: string, _prev: string | null, value: string | null) {
    if (name === 'content') this._content = value ?? ''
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

  private options(): MarkdownViewerOptions {
    return {
      content: this.content,
      label: this.getAttribute('label') ?? undefined,
      headingOffset: this.num('heading-offset'),
      openLinksInNewTab: this.hasAttribute('open-links-in-new-tab') && this.getAttribute('open-links-in-new-tab') !== 'false',
      allowImages: this.optBool('allow-images'),
      allowMailto: this.optBool('allow-mailto'),
      allowTel: this.optBool('allow-tel'),
      maxLength: this.num('max-length'),
      labels: this._labels,
    }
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
