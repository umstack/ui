import '@umstack/core/css/sticky-section'
import {
  StickySectionController,
  stickySectionScrolls,
  stickySectionStyle,
} from '@umstack/core'

export type { StickySectionOptions } from '@umstack/core'

function applyStyleProps(element: HTMLElement, styles: Record<string, string | undefined>) {
  for (const [name, value] of Object.entries(styles)) {
    if (value === undefined) element.style.removeProperty(name)
    else element.style.setProperty(name, value)
  }
}

export class UmStickySection extends HTMLElement {
  static observedAttributes = ['label', 'max-height', 'scroll-margin', 'header-offset', 'footer-offset', 'bordered']

  private section: HTMLElement | undefined
  private headerEl: HTMLElement | undefined
  private bodyEl: HTMLDivElement | undefined
  private footerEl: HTMLElement | undefined
  private controller: StickySectionController | undefined
  private mutationObserver: MutationObserver | undefined

  connectedCallback() {
    if (!this.section) {
      this.section = document.createElement('section')
      this.section.className = 'sticky-section'
      this.headerEl = document.createElement('header')
      this.headerEl.className = 'sticky-section-header'
      this.bodyEl = document.createElement('div')
      this.bodyEl.className = 'sticky-section-body'
      this.footerEl = document.createElement('footer')
      this.footerEl.className = 'sticky-section-footer'
      this.section.append(this.headerEl, this.bodyEl, this.footerEl)
      this.append(this.section)
    } else if (this.section.parentNode !== this) {
      this.append(this.section)
    }

    this.mutationObserver?.disconnect()
    this.mutationObserver = new MutationObserver(() => this.adopt())
    this.mutationObserver.observe(this, { childList: true })
    this.adopt()
    this.patch()

    this.controller?.disconnect()
    this.controller = new StickySectionController()
    this.controller.connect(this.section)
  }

  disconnectedCallback() {
    this.mutationObserver?.disconnect()
    this.controller?.disconnect()
  }

  attributeChangedCallback() {
    if (this.isConnected && this.section) {
      this.patch()
      this.controller?.syncBarHeights()
    }
  }

  private adopt() {
    if (!this.section || !this.headerEl || !this.bodyEl || !this.footerEl) return
    for (const node of [...this.childNodes]) {
      if (node === this.section) continue
      if (node instanceof Element) {
        const slot = node.getAttribute('slot')
        if (slot === 'header') {
          this.headerEl.append(node)
          continue
        }
        if (slot === 'footer') {
          this.footerEl.append(node)
          continue
        }
      }
      this.bodyEl.append(node)
    }
    this.headerEl.hidden = this.headerEl.childNodes.length === 0
    this.footerEl.hidden = this.footerEl.childNodes.length === 0
  }

  private patch() {
    const section = this.section!
    const label = this.getAttribute('label')
    if (label) section.setAttribute('aria-label', label)
    else section.removeAttribute('aria-label')
    if (this.hasAttribute('bordered')) section.dataset.bordered = ''
    else delete section.dataset.bordered

    const maxHeight = this.getAttribute('max-height') ?? undefined
    section.toggleAttribute('data-scrollable', stickySectionScrolls({ maxHeight }))

    applyStyleProps(section, stickySectionStyle({
      maxHeight,
      scrollMargin: this.getAttribute('scroll-margin') ?? undefined,
      headerOffset: this.getAttribute('header-offset') ?? undefined,
      footerOffset: this.getAttribute('footer-offset') ?? undefined,
    }))
  }
}
