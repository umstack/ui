import '@umstack/core/css/card'

export class UmCard extends HTMLElement {
  static observedAttributes = [
    'radius', 'shadow', 'full-width', 'hoverable', 'pressable',
    'blurred', 'disabled', 'disable-animation', 'footer-blurred',
  ]

  private _el: HTMLElement | null = null

  connectedCallback() {
    this._buildDom()
  }

  attributeChangedCallback() {
    if (!this.isConnected || !this._el) return
    this._patch()
  }

  private _buildDom() {
    const el = document.createElement('div')
    el.className = 'card'

    const childNodes = Array.from(this.childNodes).filter(
      (n) => !(n instanceof HTMLElement && n.classList.contains('card'))
    )
    const oldEl = this._el
    if (oldEl) {
      for (const child of Array.from(oldEl.childNodes)) {
        el.appendChild(child)
      }
    } else {
      for (const child of childNodes) {
        el.appendChild(child)
      }
    }

    this._el = el
    this.replaceChildren(el)
    this._patch()
  }

  private _patch() {
    const el = this._el!

    const radius = this.getAttribute('radius')
    if (radius) { el.dataset.radius = radius } else { delete el.dataset.radius }

    const shadow = this.getAttribute('shadow')
    if (shadow) { el.dataset.shadow = shadow } else { delete el.dataset.shadow }

    if (this.hasAttribute('full-width')) { el.dataset.fullWidth = '' } else { delete el.dataset.fullWidth }
    if (this.hasAttribute('hoverable')) { el.dataset.hoverable = '' } else { delete el.dataset.hoverable }
    if (this.hasAttribute('pressable')) { el.dataset.pressable = '' } else { delete el.dataset.pressable }
    if (this.hasAttribute('blurred')) { el.dataset.blurred = '' } else { delete el.dataset.blurred }
    if (this.hasAttribute('footer-blurred')) { el.dataset.footerBlurred = '' } else { delete el.dataset.footerBlurred }
    if (this.hasAttribute('disable-animation')) { el.dataset.disableAnimation = '' } else { delete el.dataset.disableAnimation }
    if (this.hasAttribute('disabled')) { el.dataset.disabled = 'true' } else { delete el.dataset.disabled }
  }
}

/** Wraps the authored content once. An element that moves connects again and keeps its wrapper. */
abstract class CardPart extends HTMLElement {
  protected abstract readonly tag: string
  protected abstract readonly partClass: string
  private _el: HTMLElement | null = null

  connectedCallback() {
    if (this._el?.parentNode === this) return
    this._el = document.createElement(this.tag)
    this._el.className = this.partClass
    this._el.append(...this.childNodes)
    this.append(this._el)
  }
}

export class UmCardHeader extends CardPart {
  protected readonly tag = 'header'
  protected readonly partClass = 'card-header'
}

export class UmCardBody extends CardPart {
  protected readonly tag = 'div'
  protected readonly partClass = 'card-body'
}

export class UmCardFooter extends CardPart {
  protected readonly tag = 'footer'
  protected readonly partClass = 'card-footer'
}
