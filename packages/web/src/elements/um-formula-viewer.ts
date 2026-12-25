import { FormulaViewerController } from '@umstack/core'
import type { FormulaDisplay, FormulaViewerLabels, FormulaViewerOptions } from '@umstack/core'
import { takeContent } from './text-content.js'
import '@umstack/core/css/formula-viewer'

export type { FormulaDisplay, FormulaViewerLabels, FormulaViewerOptions } from '@umstack/core'

/**
 * Renders untrusted LaTeX math expressions to native MathML without runtime dependencies.
 * Fires `um-copy` with `{ formula }`.
 *
 * A page from a server can have the formula as text inside the element, so that it is there without scripts.
 */
export class UmFormulaViewer extends HTMLElement {
  static observedAttributes = [
    'formula', 'display', 'label', 'aria-labelledby', 'show-copy-button', 'show-source-toggle', 'max-length',
  ]

  private _formula: string | undefined
  private _labels: Partial<FormulaViewerLabels> | undefined
  /** Text inside the element, used when nothing else sets the formula. */
  private authored: string | undefined
  private root: HTMLElement | undefined
  private controller: FormulaViewerController | undefined

  get formula(): string { return this._formula ?? this.getAttribute('formula') ?? this.authored ?? '' }
  set formula(next: string) { this._formula = next; this.patch() }

  get labels(): Partial<FormulaViewerLabels> | undefined { return this._labels }
  set labels(next: Partial<FormulaViewerLabels> | undefined) { this._labels = next; this.patch() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['formula', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      const content = takeContent(this, 'span', 'formula-viewer')
      this.root = content.root
      this.authored = content.text
      this.controller = new FormulaViewerController(this.root, () => this.options())
    }
    this.patch()
    this.controller!.connect()
  }

  disconnectedCallback() { this.controller?.disconnect() }

  attributeChangedCallback(name: string, _prev: string | null, value: string | null) {
    if (name === 'formula') this._formula = value ?? ''
    this.patch()
  }

  private num(name: string): number | undefined {
    const raw = this.getAttribute(name)?.trim()
    if (!raw) return undefined
    const n = Number(raw)
    return Number.isNaN(n) ? undefined : n
  }

  private options(): FormulaViewerOptions {
    const displayAttr = this.getAttribute('display')
    const display: FormulaDisplay | undefined = displayAttr === 'inline' || displayAttr === 'block' ? displayAttr : undefined
    return {
      formula: this.formula,
      display,
      label: this.getAttribute('label') ?? undefined,
      showCopyButton: this.hasAttribute('show-copy-button') && this.getAttribute('show-copy-button') !== 'false',
      showSourceToggle: this.hasAttribute('show-source-toggle') && this.getAttribute('show-source-toggle') !== 'false',
      maxLength: this.num('max-length'),
      labels: this._labels,
      onCopy: formula => { this.dispatchEvent(new CustomEvent('um-copy', { detail: { formula }, bubbles: true, composed: true })) },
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
