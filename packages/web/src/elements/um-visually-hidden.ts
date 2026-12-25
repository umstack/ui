import '@umstack/core/css/visually-hidden'
import {
  normalizeVisuallyHiddenElement,
} from '@umstack/core'

export type { VisuallyHiddenElement, VisuallyHiddenOptions } from '@umstack/core'

export class UmVisuallyHidden extends HTMLElement {
  static observedAttributes = ['focusable', 'as']

  private root: HTMLElement | undefined
  private mutationObserver: MutationObserver | undefined

  connectedCallback() {
    this.ensureRoot()
    this.mutationObserver?.disconnect()
    this.mutationObserver = new MutationObserver(() => this.adopt())
    this.mutationObserver.observe(this, { childList: true })
    this.adopt()
    this.patch()
  }

  disconnectedCallback() {
    this.mutationObserver?.disconnect()
  }

  attributeChangedCallback() {
    if (!this.isConnected) return
    this.ensureRoot()
    this.adopt()
    this.patch()
  }

  private ensureRoot() {
    const tag = normalizeVisuallyHiddenElement(this.getAttribute('as'))
    if (this.root && this.root.tagName.toLowerCase() === tag) {
      if (this.root.parentNode !== this) this.append(this.root)
      return
    }
    const next = document.createElement(tag)
    next.className = 'visually-hidden'
    if (this.root) {
      next.append(...this.root.childNodes)
      this.root.replaceWith(next)
    } else {
      this.append(next)
    }
    this.root = next
  }

  private adopt() {
    if (!this.root) return
    for (const node of [...this.childNodes]) {
      if (node !== this.root) this.root.append(node)
    }
  }

  private patch() {
    if (!this.root) return
    if (this.hasAttribute('focusable')) this.root.dataset.focusable = ''
    else delete this.root.dataset.focusable
  }
}
