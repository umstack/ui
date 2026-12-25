import '@umstack/core/css/meter'
import { computeMeter, type Radius, type SemanticColor, type Size } from '@umstack/core'

export class UmMeter extends HTMLElement {
  static observedAttributes = [
    'value', 'min', 'max', 'low', 'high', 'optimum',
    'label', 'value-label', 'show-value-label', 'locale',
    'color', 'size', 'radius', 'disable-animation',
  ]

  private _formatOptions: Intl.NumberFormatOptions | undefined
  private root: HTMLDivElement | undefined
  private nativeEl: HTMLMeterElement | undefined
  private headerEl: HTMLDivElement | undefined
  private labelEl: HTMLSpanElement | undefined
  private valueEl: HTMLSpanElement | undefined
  private fillEl: HTMLDivElement | undefined

  get formatOptions(): Intl.NumberFormatOptions | undefined { return this._formatOptions }
  set formatOptions(next: Intl.NumberFormatOptions | undefined) { this._formatOptions = next; if (this.isConnected) this.patch() }

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.root.className = 'meter'
      this.nativeEl = document.createElement('meter')
      this.nativeEl.className = 'meter-native'
      this.headerEl = document.createElement('div')
      this.headerEl.className = 'meter-label-wrapper'
      this.labelEl = document.createElement('span')
      this.labelEl.className = 'meter-label'
      this.valueEl = document.createElement('span')
      this.valueEl.className = 'meter-value'
      this.headerEl.append(this.labelEl, this.valueEl)
      const track = document.createElement('div')
      track.className = 'meter-track'
      track.setAttribute('aria-hidden', 'true')
      this.fillEl = document.createElement('div')
      this.fillEl.className = 'meter-fill'
      track.append(this.fillEl)
      this.root.append(this.nativeEl, this.headerEl, track)
      this.append(this.root)
    }
    this.patch()
  }

  attributeChangedCallback() {
    if (this.isConnected && this.root) this.patch()
  }

  private numAttr(name: string): number | undefined {
    const raw = this.getAttribute(name)
    if (raw === null || raw === '') return undefined
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : undefined
  }

  private patch() {
    const label = this.getAttribute('label') ?? undefined
    const valueLabel = this.getAttribute('value-label') ?? undefined
    const showValueLabel = this.getAttribute('show-value-label') !== 'false'
    const size = (this.getAttribute('size') as Size | null) ?? 'md'
    const radius = (this.getAttribute('radius') as Radius | null) ?? 'full'
    const color = (this.getAttribute('color') as SemanticColor | null) ?? undefined
    const disableAnimation = this.hasAttribute('disable-animation') && this.getAttribute('disable-animation') !== 'false'

    const view = computeMeter({
      value: this.numAttr('value') ?? 0,
      min: this.numAttr('min'),
      max: this.numAttr('max'),
      low: this.numAttr('low'),
      high: this.numAttr('high'),
      optimum: this.numAttr('optimum'),
      label,
      valueLabel,
      showValueLabel,
      locale: this.getAttribute('locale') ?? undefined,
      formatOptions: this._formatOptions,
      color,
      size,
      radius,
      disableAnimation,
    })

    const root = this.root!
    const meter = this.nativeEl!
    root.dataset.color = view.color
    root.dataset.status = view.status
    root.dataset.size = size
    root.dataset.radius = radius
    if (disableAnimation) root.dataset.disableAnimation = ''
    else delete root.dataset.disableAnimation

    meter.min = view.min
    meter.max = view.max
    meter.value = view.value
    if (view.low !== undefined) meter.low = view.low
    else meter.removeAttribute('low')
    if (view.high !== undefined) meter.high = view.high
    else meter.removeAttribute('high')
    if (view.optimum !== undefined) meter.optimum = view.optimum
    else meter.removeAttribute('optimum')
    if (label) meter.setAttribute('aria-label', label)
    else meter.removeAttribute('aria-label')
    meter.setAttribute('aria-valuetext', view.formattedValue)

    this.labelEl!.textContent = label ?? ''
    this.labelEl!.hidden = !label
    this.valueEl!.textContent = view.formattedValue
    this.valueEl!.hidden = !showValueLabel
    this.headerEl!.hidden = !label && !showValueLabel

    this.fillEl!.style.setProperty('--meter-value', `${view.percent}%`)
  }
}
