import '@umstack/core/css/count-up'
import {
  CountUpController,
  type CountUpEasing,
  type CountUpOptions,
} from '@umstack/core'
import { element } from './dom.js'

export class UmCountUp extends HTMLElement {
  static observedAttributes = [
    'value', 'from', 'duration', 'easing', 'locale', 'decimals',
    'prefix', 'suffix', 'start-on-visible', 'disable-animation', 'invalid-label',
  ]

  private _value: number | undefined
  private _formatOptions: Intl.NumberFormatOptions | undefined
  private _onComplete: ((value: number) => void) | undefined
  private span: HTMLSpanElement | undefined
  private readonly moving = document.createElement('span')
  private readonly final = element('span', 'count-up-final')
  private controller: CountUpController | undefined

  get value(): number {
    if (this._value !== undefined) return this._value
    const attr = this.getAttribute('value')
    return attr === null || attr === '' ? 0 : Number(attr)
  }
  set value(next: number) { this._value = next; this.controller?.sync() }

  get formatOptions(): Intl.NumberFormatOptions | undefined { return this._formatOptions }
  set formatOptions(next: Intl.NumberFormatOptions | undefined) { this._formatOptions = next; this.controller?.sync() }

  get onComplete(): ((value: number) => void) | undefined { return this._onComplete }
  set onComplete(fn: ((value: number) => void) | undefined) { this._onComplete = fn }

  connectedCallback() {
    if (!this.span) {
      this.span = document.createElement('span')
      this.span.className = 'count-up'
      this.append(this.span)
    }
    this.controller ??= new CountUpController({
      getOptions: () => this.readOptions(),
      getElement: () => this.span,
      onFrame: (text, animating, finalText) => this.applyFrame(text, animating, finalText),
    })
    this.controller.connect()
  }

  disconnectedCallback() {
    this.controller?.disconnect()
  }

  attributeChangedCallback() {
    if (this.isConnected) this.controller?.sync()
  }

  private applyFrame(text: string, animating: boolean, finalText: string) {
    const span = this.span!
    if (!animating) {
      delete span.dataset.animating
      span.textContent = text
      return
    }
    span.dataset.animating = ''
    if (!this.moving.isConnected) {
      this.moving.setAttribute('aria-hidden', 'true')
      span.replaceChildren(this.moving, this.final)
    }
    this.moving.textContent = text
    this.final.textContent = finalText
  }

  private readOptions(): CountUpOptions {
    const fromAttr = this.getAttribute('from')
    const durationAttr = this.getAttribute('duration')
    const decimalsAttr = this.getAttribute('decimals')
    const easingAttr = this.getAttribute('easing')
    return {
      value: this.value,
      from: fromAttr !== null && fromAttr !== '' ? Number(fromAttr) : undefined,
      duration: durationAttr !== null && durationAttr !== '' ? Number(durationAttr) : undefined,
      easing: (easingAttr === 'linear' ? 'linear' : 'easeOut') as CountUpEasing,
      locale: this.getAttribute('locale') ?? undefined,
      decimals: decimalsAttr !== null && decimalsAttr !== '' ? Number(decimalsAttr) : undefined,
      formatOptions: this._formatOptions,
      prefix: this.getAttribute('prefix') ?? undefined,
      suffix: this.getAttribute('suffix') ?? undefined,
      startOnVisible: this.hasAttribute('start-on-visible') && this.getAttribute('start-on-visible') !== 'false',
      disableAnimation: this.hasAttribute('disable-animation') && this.getAttribute('disable-animation') !== 'false',
      invalidLabel: this.getAttribute('invalid-label') ?? undefined,
      onComplete: value => {
        this._onComplete?.(value)
        this.dispatchEvent(new CustomEvent('um-complete', { detail: { value }, bubbles: true, composed: true }))
      },
    }
  }
}
