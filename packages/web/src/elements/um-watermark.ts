import '@umstack/core/css/watermark'
import { buildWatermarkTile, observeWatermarkProtection } from '@umstack/core'

export class UmWatermark extends HTMLElement {
  static observedAttributes = [
    'text', 'rotate', 'gap', 'offset', 'font-size', 'font-weight',
    'font-family', 'color', 'opacity', 'z-index', 'full-page', 'protect',
  ]

  private _text: string | readonly string[] | undefined
  private wrapper: HTMLDivElement | undefined
  private contentEl: HTMLDivElement | undefined
  private overlayEl: HTMLDivElement | undefined
  private stopProtection: (() => void) | undefined
  private childObserver: MutationObserver | undefined

  get text(): string | readonly string[] { return this._text ?? this.getAttribute('text') ?? '' }
  set text(next: string | readonly string[]) { this._text = next; if (this.isConnected) this.patch() }

  connectedCallback() {
    if (!this.wrapper) {
      this.wrapper = document.createElement('div')
      this.wrapper.className = 'watermark'
      this.contentEl = document.createElement('div')
      this.contentEl.className = 'watermark-content'
      this.overlayEl = document.createElement('div')
      this.overlayEl.className = 'watermark-overlay'
      this.overlayEl.setAttribute('aria-hidden', 'true')
      this.wrapper.append(this.contentEl, this.overlayEl)
      this.append(this.wrapper)
    }
    this.childObserver?.disconnect()
    this.childObserver = new MutationObserver(() => this.adoptChildren())
    this.childObserver.observe(this, { childList: true })
    this.adoptChildren()
    this.patch()
  }

  disconnectedCallback() {
    this.stopProtection?.()
    this.stopProtection = undefined
    this.childObserver?.disconnect()
  }

  attributeChangedCallback() {
    if (this.isConnected && this.wrapper) this.patch()
  }

  private adoptChildren() {
    if (!this.wrapper || !this.contentEl) return
    for (const node of [...this.childNodes]) {
      if (node === this.wrapper) continue
      this.contentEl.append(node)
    }
  }

  private parsePair(name: string): readonly [number, number] | undefined {
    const raw = this.getAttribute(name)
    if (!raw) return undefined
    const parts = raw.split(/[,\s]+/).map(Number)
    if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
      return [parts[0]!, parts[1]!]
    }
    if (parts.length === 1 && Number.isFinite(parts[0])) {
      return [parts[0]!, parts[0]!]
    }
    return undefined
  }

  private numAttr(name: string): number | undefined {
    const raw = this.getAttribute(name)
    if (raw === null || raw === '') return undefined
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : undefined
  }

  private patch() {
    const wrapper = this.wrapper!
    const overlay = this.overlayEl!
    const fullPage = this.hasAttribute('full-page') && this.getAttribute('full-page') !== 'false'
    const protect = this.hasAttribute('protect') && this.getAttribute('protect') !== 'false'

    const tile = buildWatermarkTile({
      text: this.text,
      rotate: this.numAttr('rotate'),
      gap: this.parsePair('gap'),
      offset: this.parsePair('offset'),
      fontSize: this.numAttr('font-size'),
      fontWeight: this.getAttribute('font-weight') ?? undefined,
      fontFamily: this.getAttribute('font-family') ?? undefined,
      color: this.getAttribute('color') ?? undefined,
      opacity: this.numAttr('opacity'),
      zIndex: this.numAttr('z-index'),
      fullPage,
      protect,
    })

    if (fullPage) wrapper.dataset.fullPage = ''
    else delete wrapper.dataset.fullPage

    if (tile.isEmpty) {
      overlay.hidden = true
    } else {
      overlay.hidden = false
      overlay.className = 'watermark-overlay'
      overlay.setAttribute('aria-hidden', 'true')
      overlay.removeAttribute('style')
      for (const [key, value] of Object.entries(tile.styleVars)) {
        overlay.style.setProperty(key, value)
      }
      if (!wrapper.contains(overlay)) wrapper.append(overlay)
    }

    this.stopProtection?.()
    this.stopProtection = undefined
    if (protect && !tile.isEmpty) {
      this.stopProtection = observeWatermarkProtection(wrapper, () => this.overlayEl ?? null, () => this.patch())
    }
  }
}
