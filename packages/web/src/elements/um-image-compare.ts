import { ImageCompareController } from '@umstack/core'
import type { ImageCompareLabels, ImageCompareOptions, ImageCompareOrientation } from '@umstack/core'
import '@umstack/core/css/image-compare'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { ImageCompareLabels, ImageCompareOptions, ImageCompareOrientation } from '@umstack/core'

function parseNum(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === '') return undefined
  const n = Number(raw)
  return Number.isFinite(n) ? n : undefined
}

/**
 * Before-and-after image comparison slider with native range input and pointer drag.
 * Fires `um-position-change` with `{ position }`.
 */
export class UmImageCompare extends HTMLElement {
  static observedAttributes = [
    'before-src', 'before-alt', 'after-src', 'after-alt', 'before-label', 'after-label',
    'label', 'position', 'default-position', 'step', 'orientation', 'disabled', 'readonly', 'name',
  ]

  private _position: number | undefined
  private _labels: Partial<ImageCompareLabels> | undefined
  private root: HTMLElement | undefined
  private controller: ImageCompareController | undefined
  private stopI18n: (() => void) | undefined

  get position(): number | undefined { return this._position !== undefined ? this._position : parseNum(this.getAttribute('position')) }
  set position(v: number | undefined) { this._position = v; this.controller?.sync() }

  get labels(): Partial<ImageCompareLabels> | undefined { return this._labels }
  set labels(v: Partial<ImageCompareLabels> | undefined) { this._labels = v; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['position', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = document.createElement('section')
      this.root.className = 'image-compare'
      this.append(this.root)
      this.controller = new ImageCompareController(this.root, () => this.options())
    }
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback(name: string) {
    if (name === 'position') this._position = undefined
    this.controller?.sync()
  }

  private options(): ImageCompareOptions {
    const orient = this.getAttribute('orientation')
    const orientation: ImageCompareOrientation | undefined = orient === 'vertical' || orient === 'horizontal' ? orient : undefined
    return {
      beforeSrc: this.getAttribute('before-src') ?? '',
      beforeAlt: this.getAttribute('before-alt') ?? '',
      afterSrc: this.getAttribute('after-src') ?? '',
      afterAlt: this.getAttribute('after-alt') ?? '',
      beforeLabel: this.hasAttribute('before-label') ? this.getAttribute('before-label') ?? '' : undefined,
      afterLabel: this.hasAttribute('after-label') ? this.getAttribute('after-label') ?? '' : undefined,
      label: this.getAttribute('label') ?? undefined,
      position: this.position,
      defaultPosition: parseNum(this.getAttribute('default-position')),
      step: parseNum(this.getAttribute('step')),
      orientation,
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      name: this.getAttribute('name') ?? undefined,
      labels: this._labels,
      i18n: getElementI18n(this),
      onPositionChange: position => {
        this.dispatchEvent(new CustomEvent('um-position-change', { detail: { position }, bubbles: true, composed: true }))
      },
    }
  }
}
