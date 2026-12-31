import '@umstack/core/css/snap-row'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import {
  SnapRowController,
  snapRowItemLabel,
  snapRowLabels,
  snapRowPositionText,
  snapRowStyle,
  type SnapRowAlign,
  type SnapRowLabels,
} from '@umstack/core'

export type { SnapRowAlign, SnapRowLabels, SnapRowOptions } from '@umstack/core'

const SNAP_ALIGNS = new Set(['start', 'center', 'end'])

function applyStyleProps(element: HTMLElement, styles: Record<string, string | undefined>) {
  for (const [name, value] of Object.entries(styles)) {
    if (value === undefined) element.style.removeProperty(name)
    else element.style.setProperty(name, value)
  }
}

function parseNumberAttr(value: string | null): number | undefined {
  if (value === null || value.trim() === '') return undefined
  const num = Number(value)
  return Number.isFinite(num) ? num : undefined
}

function arrow(symbol: string): HTMLSpanElement {
  const span = document.createElement('span')
  span.className = 'um-mirror-rtl'
  span.setAttribute('aria-hidden', 'true')
  span.textContent = symbol
  return span
}

export class UmSnapRow extends HTMLElement {
  static observedAttributes = ['label', 'item-width', 'gap', 'snap-align', 'index', 'default-index', 'hide-controls']

  private _labels: Partial<SnapRowLabels> | undefined
  private root: HTMLElement | undefined
  private track: HTMLDivElement | undefined
  private footer: HTMLDivElement | undefined
  private controls: HTMLDivElement | undefined
  private prevBtn: HTMLButtonElement | undefined
  private nextBtn: HTMLButtonElement | undefined
  private indicators: HTMLDivElement | undefined
  private positionEl: HTMLOutputElement | undefined
  private controller: SnapRowController | undefined
  private stopI18n: (() => void) | undefined
  private mutationObserver: MutationObserver | undefined

  get labels(): Partial<SnapRowLabels> | undefined {
    return this._labels
  }
  set labels(value: Partial<SnapRowLabels> | undefined) {
    this._labels = value
    if (this.isConnected) this.renderChrome()
  }

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('section')
      this.root.className = 'snap-row'

      this.track = document.createElement('div')
      this.track.className = 'snap-row-track'
      this.track.setAttribute('role', 'group')
      this.track.tabIndex = 0

      this.footer = document.createElement('div')
      this.footer.className = 'snap-row-footer'

      this.controls = document.createElement('div')
      this.controls.className = 'snap-row-controls'

      this.prevBtn = document.createElement('button')
      this.prevBtn.type = 'button'
      this.prevBtn.className = 'snap-row-button'
      this.prevBtn.append(arrow('←'))
      this.prevBtn.addEventListener('click', () => this.controller?.step(-1))

      this.nextBtn = document.createElement('button')
      this.nextBtn.type = 'button'
      this.nextBtn.className = 'snap-row-button'
      this.nextBtn.append(arrow('→'))
      this.nextBtn.addEventListener('click', () => this.controller?.step(1))

      this.controls.append(this.prevBtn, this.nextBtn)

      this.indicators = document.createElement('div')
      this.indicators.className = 'snap-row-indicators'

      this.positionEl = document.createElement('output')
      this.positionEl.className = 'snap-row-position'
      // The controller speaks the position, so a quick series does not read every card.
      this.positionEl.setAttribute('aria-live', 'off')

      this.footer.append(this.controls, this.indicators, this.positionEl)
      this.root.append(this.track, this.footer)
      this.append(this.root)
    } else if (this.root.parentNode !== this) {
      this.append(this.root)
    }

    this.mutationObserver?.disconnect()
    this.mutationObserver = new MutationObserver(() => this.adopt())
    this.mutationObserver.observe(this, { childList: true })
    this.adopt()

    this.controller?.disconnect()
    this.controller = new SnapRowController({
      getOptions: () => ({
        label: this.getAttribute('label') ?? undefined,
        itemWidth: this.getAttribute('item-width') ?? undefined,
        gap: this.getAttribute('gap') ?? undefined,
        snapAlign: this.parsedAlign(),
        index: parseNumberAttr(this.getAttribute('index')),
        defaultIndex: parseNumberAttr(this.getAttribute('default-index')),
        hideControls: this.hasAttribute('hide-controls'),
        labels: this._labels,
        onIndexChange: index => {
          this.dispatchEvent(new CustomEvent('um-change', {
            bubbles: true,
            composed: true,
            detail: { index },
          }))
        },
      }),
      onUpdate: () => this.renderChrome(),
    })

    this.patchStyles()
    this.controller.connect(this.track!)
    this.renderChrome()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => {
      this.patchStyles()
      this.renderChrome()
    })
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.mutationObserver?.disconnect()
    this.controller?.disconnect()
  }

  attributeChangedCallback() {
    if (!this.isConnected || !this.root) return
    this.patchStyles()
    this.controller?.syncControlled()
    this.renderChrome()
  }

  private parsedAlign(): SnapRowAlign {
    const raw = this.getAttribute('snap-align')
    return raw && SNAP_ALIGNS.has(raw) ? (raw as SnapRowAlign) : 'start'
  }

  private adopt() {
    if (!this.root || !this.track) return
    for (const node of [...this.childNodes]) {
      if (node !== this.root) this.track.append(node)
    }
    this.controller?.syncCount()
  }

  private patchStyles() {
    if (!this.root || !this.track) return
    const copy = snapRowLabels(this._labels, this.getAttribute('label') ?? undefined, getElementI18n(this))
    this.root.setAttribute('aria-label', copy.label)
    this.track.setAttribute('aria-label', copy.label)
    this.track.dataset.snapAlign = this.parsedAlign()
    applyStyleProps(this.track, snapRowStyle({
      itemWidth: this.getAttribute('item-width') ?? undefined,
      gap: this.getAttribute('gap') ?? undefined,
    }))
  }

  private renderChrome() {
    if (!this.controls || !this.prevBtn || !this.nextBtn || !this.indicators || !this.positionEl) return
    const copy = snapRowLabels(this._labels, this.getAttribute('label') ?? undefined, getElementI18n(this))
    const { index, total } = this.controller?.state ?? { index: 0, total: this.track?.children.length ?? 0 }

    this.controls.hidden = this.hasAttribute('hide-controls')
    this.prevBtn.setAttribute('aria-label', copy.previous)
    this.nextBtn.setAttribute('aria-label', copy.next)
    this.prevBtn.ariaDisabled = String(index <= 0 || total <= 1)
    this.nextBtn.ariaDisabled = String(index >= total - 1 || total <= 1)

    this.positionEl.textContent = snapRowPositionText(index, total, copy.position)

    const existingDots = this.indicators.querySelectorAll<HTMLButtonElement>('.snap-row-dot')
    if (existingDots.length !== total) {
      this.indicators.replaceChildren()
      for (let i = 0; i < total; i++) {
        const dot = document.createElement('button')
        dot.type = 'button'
        dot.className = 'snap-row-dot'
        dot.addEventListener('click', () => this.controller?.goTo(i))
        this.indicators.append(dot)
      }
    }
    const dots = this.indicators.querySelectorAll<HTMLButtonElement>('.snap-row-dot')
    dots.forEach((dot, i) => {
      dot.setAttribute('aria-label', snapRowItemLabel(i, total, copy.item))
      if (i === index) dot.setAttribute('aria-current', 'true')
      else dot.removeAttribute('aria-current')
    })
  }
}
