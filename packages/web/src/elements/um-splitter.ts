import { SplitterController } from '@umstack/core'
import type { SplitterLabels, SplitterOptions } from '@umstack/core'
import { adoptChildren, createPart, flagAttribute, numberAttribute, slotOf, upgradeProperties } from './slotted.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/splitter'

export type { SplitterLabels, SplitterOptions, SplitterOrientation } from '@umstack/core'

/**
 * Two panels with a movable border (`<um-splitter>`). Children with `slot="end"` go to the second panel, others to the
 * first. Fires `um-size-change` and `um-size-commit` with `{ size }`.
 */
export class UmSplitter extends HTMLElement {
  static observedAttributes = ['orientation', 'size', 'default-size', 'min-size', 'max-size', 'step', 'collapsible', 'disabled', 'label']

  private _labels: Partial<SplitterLabels> | undefined
  private root: HTMLElement | undefined
  private startPanel = createPart('div', 'splitter-panel splitter-start')
  private endPanel = createPart('div', 'splitter-panel splitter-end')
  private controller: SplitterController | undefined
  private stopI18n: (() => void) | undefined
  private stopAdopting: (() => void) | undefined

  get labels(): Partial<SplitterLabels> | undefined { return this._labels }
  set labels(value: Partial<SplitterLabels> | undefined) { this._labels = value; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      upgradeProperties(this, ['labels'])
      this.root = createPart('div', 'splitter')
      this.root.append(this.startPanel, createPart('div', 'splitter-handle'), this.endPanel)
      this.controller = new SplitterController(this.root, () => this.readOptions())
      this.append(this.root)
    }
    this.stopAdopting?.()
    this.stopAdopting = adoptChildren(this, this.root, node => (slotOf(node) === 'end' ? this.endPanel : this.startPanel).append(node))
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.stopAdopting?.()
    this.stopAdopting = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback() { this.controller?.sync() }

  private readOptions(): SplitterOptions {
    return {
      orientation: this.getAttribute('orientation') === 'vertical' ? 'vertical' : 'horizontal',
      size: numberAttribute(this, 'size'),
      defaultSize: numberAttribute(this, 'default-size'),
      minSize: numberAttribute(this, 'min-size'),
      maxSize: numberAttribute(this, 'max-size'),
      step: numberAttribute(this, 'step'),
      collapsible: flagAttribute(this, 'collapsible'),
      disabled: flagAttribute(this, 'disabled'),
      label: this.getAttribute('label') ?? undefined,
      labels: this._labels,
      i18n: getElementI18n(this),
      onSizeChange: size => this.emit('um-size-change', size),
      onSizeCommit: size => this.emit('um-size-commit', size),
    }
  }

  private emit(type: string, size: number) {
    this.dispatchEvent(new CustomEvent(type, { detail: { size }, bubbles: true, composed: true }))
  }
}
