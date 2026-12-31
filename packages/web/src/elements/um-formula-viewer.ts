import { FormulaViewerController } from '@umstack/core'
import type { FormulaDisplay, FormulaViewerLabels, FormulaViewerOptions } from '@umstack/core'
import { takeContent } from './text-content.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'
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
  private stopI18n: (() => void) | undefined
  private root: HTMLElement | undefined
  private controller: FormulaViewerController | undefined

  get formula(): string { return this._formula ?? this.getAttribute('formula') ?? '' }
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
      this.root = takeContent(this, 'formula', 'span', 'formula-viewer')
      this.controller = new FormulaViewerController(this.root, () => this.options())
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
      i18n: getElementI18n(this),
      onCopy: formula => { this.dispatchEvent(new CustomEvent('um-copy', { detail: { formula }, bubbles: true, composed: true })) },
    }
  }

  private patch() {
    if (!this.root) return
    // The formula itself carries the label; a name on this plain wrapper would not be read.
    const labelledBy = this.getAttribute('aria-labelledby')
    if (labelledBy === null) this.root.removeAttribute('aria-labelledby')
    else this.root.setAttribute('aria-labelledby', labelledBy)
    this.controller?.sync()
  }
}
