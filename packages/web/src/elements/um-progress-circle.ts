import { progressPercent } from '@umstack/core'
import '@umstack/core/css/progress-circle'
import { setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

const RADIUS = 16
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const CIRCUMFERENCE_STR = String(CIRCUMFERENCE)
const SVG_NS = 'http://www.w3.org/2000/svg'

export class UmProgressCircle extends HTMLElement {
  static observedAttributes = [
    'value', 'min', 'max', 'stroke-width', 'color', 'size',
    'indeterminate', 'disable-animation', 'label',
  ]

  private _el: HTMLDivElement | null = null
  private _progress: HTMLProgressElement | null = null
  private _bgCircle: SVGCircleElement | null = null
  private _fillCircle: SVGCircleElement | null = null
  private _stopI18n: (() => void) | undefined

  connectedCallback() {
    if (!this._el) this._buildDom()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => {
      if (this._el) this._patch()
    })
    this._patch()
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
  }

  attributeChangedCallback(_name: string, oldValue: string | null, newValue: string | null) {
    if (oldValue === newValue || !this.isConnected || !this._el) return
    this._patch()
  }

  private _buildDom() {
    const el = document.createElement('div')
    el.className = 'progress-circle'

    const progress = document.createElement('progress')
    progress.className = 'progress-native'
    progress.max = 100
    el.appendChild(progress)

    const svg = document.createElementNS(SVG_NS, 'svg')
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('class', 'progress-circle-track')
    svg.setAttribute('viewBox', '0 0 36 36')
    svg.setAttribute('fill', 'none')

    const bgCircle = document.createElementNS(SVG_NS, 'circle')
    bgCircle.setAttribute('class', 'progress-circle-bg')
    bgCircle.setAttribute('cx', '18')
    bgCircle.setAttribute('cy', '18')
    bgCircle.setAttribute('r', String(RADIUS))
    svg.appendChild(bgCircle)

    const fillCircle = document.createElementNS(SVG_NS, 'circle')
    fillCircle.setAttribute('class', 'progress-circle-fill')
    fillCircle.setAttribute('cx', '18')
    fillCircle.setAttribute('cy', '18')
    fillCircle.setAttribute('r', String(RADIUS))
    fillCircle.setAttribute('stroke-dasharray', CIRCUMFERENCE_STR)
    fillCircle.setAttribute('stroke-linecap', 'round')
    fillCircle.setAttribute('transform', 'rotate(-90 18 18)')
    svg.appendChild(fillCircle)

    el.appendChild(svg)

    // Move existing children (slot content) into content div once
    if (this.childNodes.length > 0) {
      const contentDiv = document.createElement('div')
      contentDiv.className = 'progress-circle-content'
      while (this.firstChild) contentDiv.appendChild(this.firstChild)
      el.appendChild(contentDiv)
    }

    this._el = el
    this._progress = progress
    this._bgCircle = bgCircle
    this._fillCircle = fillCircle
    this.replaceChildren(el)
  }

  private _patch() {
    const el = this._el!
    const progress = this._progress!
    const bgCircle = this._bgCircle!
    const fillCircle = this._fillCircle!

    const value = Number(this.getAttribute('value') ?? 0)
    const min = Number(this.getAttribute('min') ?? 0)
    const max = Number(this.getAttribute('max') ?? 100)
    const strokeWidth = String(Number(this.getAttribute('stroke-width') ?? 3))
    const pct = progressPercent(value, min, max)
    const offset = CIRCUMFERENCE - (pct / 100) * CIRCUMFERENCE

    const color = this.getAttribute('color') || null
    const size = this.getAttribute('size') || null
    const indeterminate = this.hasAttribute('indeterminate')
    const disableAnimation = this.hasAttribute('disable-animation')
    const label = this.getAttribute('label') || getElementI18n(this).t('progressCircle.label', 'Progress')

    if (progress.getAttribute('aria-label') !== label) progress.setAttribute('aria-label', label)
    if (indeterminate) {
      if (progress.hasAttribute('value')) progress.removeAttribute('value')
      if (progress.hasAttribute('aria-valuetext')) progress.removeAttribute('aria-valuetext')
    } else {
      if (progress.value !== pct || !progress.hasAttribute('value')) progress.value = pct
      const valueText = `${Math.round(pct)}%`
      if (progress.getAttribute('aria-valuetext') !== valueText) progress.setAttribute('aria-valuetext', valueText)
    }

    setData(el, 'color', color)
    setData(el, 'size', size)
    setData(el, 'indeterminate', indeterminate ? '' : null)
    setData(el, 'disableAnimation', disableAnimation ? '' : null)

    if (bgCircle.getAttribute('stroke-width') !== strokeWidth) bgCircle.setAttribute('stroke-width', strokeWidth)
    if (fillCircle.getAttribute('stroke-width') !== strokeWidth) fillCircle.setAttribute('stroke-width', strokeWidth)
    const dashOffset = indeterminate ? '0' : String(offset)
    if (fillCircle.getAttribute('stroke-dashoffset') !== dashOffset) fillCircle.setAttribute('stroke-dashoffset', dashOffset)
  }
}
