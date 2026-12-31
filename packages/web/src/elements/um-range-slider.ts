import { RangeSliderController } from '@umstack/core'
import type { RangeSliderLabels, RangeSliderOptions, RangeSliderValue, SemanticColor, Size } from '@umstack/core'
import { createPart, flagAttribute, listAttribute, numberAttribute, upgradeProperties } from './slotted.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/range-slider'

export type { RangeSliderLabels, RangeSliderOptions, RangeSliderValue } from '@umstack/core'

/**
 * Slider with two handles (`<um-range-slider>`). Like the other fields, it keeps its own value: read or assign `value`.
 * Fires `um-value-change` and `um-value-commit` with `{ value }`.
 */
export class UmRangeSlider extends HTMLElement {
  static observedAttributes = [
    'default-value', 'min', 'max', 'step', 'min-distance', 'start-name', 'end-name', 'label', 'description', 'show-value',
    'color', 'size', 'disabled', 'locale', 'aria-label', 'aria-labelledby', 'aria-describedby',
  ]

  private _labels: Partial<RangeSliderLabels> | undefined
  private _formatOptions: Intl.NumberFormatOptions | undefined
  private assigned: RangeSliderValue | undefined
  private root: HTMLElement | undefined
  private controller: RangeSliderController | undefined
  private stopI18n: (() => void) | undefined

  /** Both values. Assigning them fires no event. */
  get value(): RangeSliderValue { return this.controller?.value ?? this.assigned ?? new RangeSliderController(undefined, () => this.readOptions()).value }
  set value(value: RangeSliderValue) {
    this.assigned = value
    this.controller?.setValue(value)
  }
  get labels(): Partial<RangeSliderLabels> | undefined { return this._labels }
  set labels(value: Partial<RangeSliderLabels> | undefined) { this._labels = value; this.controller?.sync() }
  get formatOptions(): Intl.NumberFormatOptions | undefined { return this._formatOptions }
  set formatOptions(value: Intl.NumberFormatOptions | undefined) { this._formatOptions = value; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      upgradeProperties(this, ['value', 'labels', 'formatOptions'])
      this.root = createPart('div', 'slider range-slider')
      this.append(this.root)
      this.controller = new RangeSliderController(this.root, () => this.readOptions())
      if (this.assigned) this.controller.setValue(this.assigned)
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

  attributeChangedCallback() { this.controller?.sync() }

  private readOptions(): RangeSliderOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    const [start, end] = listAttribute<number>(this.getAttribute('default-value'))
    return {
      defaultValue: typeof start === 'number' && typeof end === 'number' ? [start, end] : undefined,
      min: numberAttribute(this, 'min'),
      max: numberAttribute(this, 'max'),
      step: numberAttribute(this, 'step'),
      minDistance: numberAttribute(this, 'min-distance'),
      startName: text('start-name'),
      endName: text('end-name'),
      label: text('label'),
      description: text('description'),
      showValue: flagAttribute(this, 'show-value'),
      formatOptions: this._formatOptions,
      color: text('color') as SemanticColor | undefined,
      size: text('size') as Size | undefined,
      disabled: flagAttribute(this, 'disabled'),
      locale: text('locale'),
      'aria-label': text('aria-label'),
      'aria-labelledby': text('aria-labelledby'),
      'aria-describedby': text('aria-describedby'),
      labels: this._labels,
      i18n: getElementI18n(this),
      onValueChange: value => this.emit('um-value-change', value),
      onValueCommit: value => this.emit('um-value-commit', value),
    }
  }

  private emit(type: string, value: [number, number]) {
    this.dispatchEvent(new CustomEvent(type, { detail: { value }, bubbles: true, composed: true }))
  }
}
