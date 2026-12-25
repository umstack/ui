import '@umstack/core/css/masonry'
import { MasonryController, masonryStyle } from '@umstack/core'

export type { MasonryOptions } from '@umstack/core'

function applyStyleProps(element: HTMLElement, styles: Record<string, string | undefined>) {
  for (const [name, value] of Object.entries(styles)) {
    if (value === undefined) element.style.removeProperty(name)
    else element.style.setProperty(name, value)
  }
}

export class UmMasonry extends HTMLElement {
  static observedAttributes = ['columns', 'min-item-width', 'gap', 'row-unit']

  private root: HTMLDivElement | undefined
  private controller: MasonryController | undefined
  private mutationObserver: MutationObserver | undefined

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.root.className = 'masonry'
      this.append(this.root)
    } else if (this.root.parentNode !== this) {
      this.append(this.root)
    }

    this.mutationObserver?.disconnect()
    this.mutationObserver = new MutationObserver(() => this.adopt())
    this.mutationObserver.observe(this, { childList: true })
    this.adopt()
    this.patch()

    this.controller?.disconnect()
    this.controller = new MasonryController(() => {
      const raw = this.getAttribute('row-unit')
      const num = raw !== null ? Number(raw) : 1
      return Number.isFinite(num) && num > 0 ? num : 1
    })
    this.controller.connect(this.root)
  }

  disconnectedCallback() {
    this.mutationObserver?.disconnect()
    this.controller?.disconnect()
  }

  attributeChangedCallback() {
    if (this.isConnected && this.root) {
      this.patch()
      this.controller?.layout()
    }
  }

  private adopt() {
    if (!this.root) return
    for (const node of [...this.childNodes]) {
      if (node !== this.root) this.root.append(node)
    }
  }

  private patch() {
    const root = this.root!
    const rawCols = this.getAttribute('columns')
    const columns = rawCols !== null && rawCols.trim() !== '' ? Number(rawCols) : undefined
    const styles = masonryStyle({
      columns,
      minItemWidth: this.getAttribute('min-item-width') ?? undefined,
      gap: this.getAttribute('gap') ?? undefined,
    })
    applyStyleProps(root, styles)
    if (styles['--masonry-min'] !== undefined) root.dataset.autoFit = ''
    else delete root.dataset.autoFit
  }
}
