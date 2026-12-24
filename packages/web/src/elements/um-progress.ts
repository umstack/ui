import { progressPercent } from '@umstack/core'
import '@umstack/core/css/progress'

export class UmProgress extends HTMLElement {
  static observedAttributes = [
    'value', 'min', 'max', 'color', 'size', 'radius',
    'label', 'show-value-label', 'value-label',
    'striped', 'indeterminate', 'disable-animation',
  ]

  private _el: HTMLDivElement | null = null
  private _progress: HTMLProgressElement | null = null
  private _track: HTMLDivElement | null = null
  private _indicator: HTMLDivElement | null = null
  private _labelWrapper: HTMLDivElement | null = null
  private _labelEl: HTMLSpanElement | null = null
  private _valueEl: HTMLSpanElement | null = null

  connectedCallback() {
    if (!this._el) this._buildDom()
    this._patch()
  }

  attributeChangedCallback(_name: string, oldValue: string | null, newValue: string | null) {
    if (oldValue === newValue || !this.isConnected || !this._el) return
    this._patch()
  }

  private _buildDom() {
    const el = document.createElement('div')
    el.className = 'progress'

    const progress = document.createElement('progress')
    progress.className = 'progress-native'
    progress.max = 100
    el.appendChild(progress)

    const track = document.createElement('div')
    track.className = 'progress-track'
    track.setAttribute('aria-hidden', 'true')

    const indicator = document.createElement('div')
    indicator.className = 'progress-indicator'
    track.appendChild(indicator)
    el.appendChild(track)

    this._el = el
    this._progress = progress
    this._track = track
    this._indicator = indicator
    this.replaceChildren(el)
  }

  private _patch() {
    const el = this._el!
    const progress = this._progress!
    const track = this._track!
    const indicator = this._indicator!

    const value = Number(this.getAttribute('value') ?? 0)
    const min = Number(this.getAttribute('min') ?? 0)
    const max = Number(this.getAttribute('max') ?? 100)
    const pct = progressPercent(value, min, max)

    const color = this.getAttribute('color')
    const size = this.getAttribute('size')
    const radius = this.getAttribute('radius')
    const label = this.getAttribute('label')
    const valueLabel = this.getAttribute('value-label')
    const showValueLabel = this.hasAttribute('show-value-label')
    const striped = this.hasAttribute('striped')
    const indeterminate = this.hasAttribute('indeterminate')
    const disableAnimation = this.hasAttribute('disable-animation')
    const displayValue = valueLabel || `${Math.round(pct)}%`

    if (indeterminate) {
      if (progress.hasAttribute('value')) progress.removeAttribute('value')
      if (progress.hasAttribute('aria-valuetext')) progress.removeAttribute('aria-valuetext')
      indicator.style.removeProperty('--progress-value')
    } else {
      if (progress.value !== pct || !progress.hasAttribute('value')) progress.value = pct
      if (progress.getAttribute('aria-valuetext') !== displayValue) progress.setAttribute('aria-valuetext', displayValue)
      const pctStr = `${pct}%`
      if (indicator.style.getPropertyValue('--progress-value') !== pctStr) {
        indicator.style.setProperty('--progress-value', pctStr)
      }
    }

    if (label) {
      if (progress.getAttribute('aria-label') !== label) progress.setAttribute('aria-label', label)
    } else if (progress.hasAttribute('aria-label')) {
      progress.removeAttribute('aria-label')
    }

    setData(el, 'color', color)
    setData(el, 'size', size)
    setData(el, 'radius', radius)
    setData(el, 'striped', striped ? '' : null)
    setData(el, 'indeterminate', indeterminate ? '' : null)
    setData(el, 'disableAnimation', disableAnimation ? '' : null)

    if (label || showValueLabel) {
      if (!this._labelWrapper) {
        this._labelWrapper = document.createElement('div')
        this._labelWrapper.className = 'progress-label-wrapper'
      }
      if (label) {
        if (!this._labelEl) {
          this._labelEl = document.createElement('span')
          this._labelEl.className = 'progress-label'
        }
        if (this._labelEl.textContent !== label) this._labelEl.textContent = label
        if (this._labelEl.parentNode !== this._labelWrapper) {
          this._labelWrapper.insertBefore(this._labelEl, this._labelWrapper.firstChild)
        }
      } else if (this._labelEl?.parentNode) {
        this._labelEl.remove()
      }

      if (showValueLabel) {
        if (!this._valueEl) {
          this._valueEl = document.createElement('span')
          this._valueEl.className = 'progress-value'
        }
        if (this._valueEl.textContent !== displayValue) this._valueEl.textContent = displayValue
        if (this._valueEl.parentNode !== this._labelWrapper) this._labelWrapper.appendChild(this._valueEl)
      } else if (this._valueEl?.parentNode) {
        this._valueEl.remove()
      }

      if (this._labelWrapper.parentNode !== el) el.insertBefore(this._labelWrapper, track)
    } else if (this._labelWrapper?.parentNode) {
      this._labelWrapper.remove()
    }
  }
}

function setData(el: HTMLElement, name: string, value: string | null) {
  if (value == null) {
    if (name in el.dataset) delete el.dataset[name]
  } else if (el.dataset[name] !== value) {
    el.dataset[name] = value
  }
}
