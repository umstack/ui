import { DiffViewerController } from '@umstack/core'
import type { DiffViewerLabels, DiffViewerOptions, DiffViewerView } from '@umstack/core'
import '@umstack/core/css/diff-viewer'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { DiffViewerLabels, DiffViewerOptions, DiffViewerResult, DiffViewerView } from '@umstack/core'

/**
 * Compares oldText and newText, set as properties or as old-text and new-text attributes.
 * Fires um-view-change with { view } and um-compare with the DiffViewerResult.
 */
export class UmDiffViewer extends HTMLElement {
  static observedAttributes = ['old-text', 'new-text', 'label', 'aria-labelledby', 'view', 'context', 'max-length', 'hide-view-switch', 'text-lang']

  private readonly texts = { oldText: '', newText: '' }
  private localized: Partial<DiffViewerLabels> | undefined
  private root: HTMLElement | undefined
  private queued = false
  private controller: DiffViewerController | undefined
  private stopI18n: (() => void) | undefined

  /** Properties keep long texts out of the attributes. */
  get oldText(): string { return this.texts.oldText }
  set oldText(value: string) { this.setText('oldText', value) }
  get newText(): string { return this.texts.newText }
  set newText(value: string) { this.setText('newText', value) }
  /** The controlled view. Undefined leaves the choice to the element. */
  get view(): DiffViewerView | undefined { return this.choice('view') }
  set view(value: DiffViewerView | undefined) {
    if (value === undefined) this.removeAttribute('view')
    else this.setAttribute('view', value)
  }
  get labels(): Partial<DiffViewerLabels> | undefined { return this.localized }
  set labels(value: Partial<DiffViewerLabels> | undefined) { this.localized = value; this.patch() }

  connectedCallback() {
    if (!this.root) {
      // Values assigned before the element was defined hide the accessors.
      for (const name of ['oldText', 'newText', 'view', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = document.createElement('section')
      this.root.className = 'diff-viewer'
      this.append(this.root)
      this.controller = new DiffViewerController(this.root, () => this.options())
    }
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.patch())
    this.patch()
    this.controller!.connect()
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback(name: string, _previous: string | null, value: string | null) {
    if (name === 'old-text') this.setText('oldText', value)
    else if (name === 'new-text') this.setText('newText', value)
    else this.patch()
  }

  /** Waits for the other text, so that setting both compares once. */
  private setText(name: 'oldText' | 'newText', value: string | null | undefined) {
    this.texts[name] = value ?? ''
    if (this.queued || !this.root) return
    this.queued = true
    queueMicrotask(() => {
      this.queued = false
      this.controller?.sync()
    })
  }

  private choice(name: string): DiffViewerView | undefined {
    const value = this.getAttribute(name)
    return value === 'split' || value === 'unified' ? value : undefined
  }

  private number(name: string): number | undefined {
    const value = this.getAttribute(name)?.trim()
    const result = value ? Number(value) : NaN
    return Number.isNaN(result) ? undefined : result
  }

  private options(): DiffViewerOptions {
    return {
      ...this.texts,
      label: this.getAttribute('label') ?? undefined,
      view: this.view,
      defaultView: this.choice('default-view'),
      context: this.number('context'),
      maxLength: this.number('max-length'),
      hideViewSwitch: this.hasAttribute('hide-view-switch'),
      textLang: this.getAttribute('text-lang') ?? undefined,
      labels: this.localized,
      i18n: getElementI18n(this),
      onViewChange: view => { this.emit('um-view-change', { view }) },
      onCompare: result => { this.emit('um-compare', result) },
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
