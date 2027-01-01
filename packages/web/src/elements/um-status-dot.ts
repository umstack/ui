import '@umstack/core/css/status-dot'
import { resolveStatusDot, type Size, type StatusDotLive, type StatusDotStatus } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export class UmStatusDot extends HTMLElement {
  static observedAttributes = ['status', 'label', 'size', 'pulse', 'live', 'disable-animation']

  private root: HTMLSpanElement | undefined
  private indicator: HTMLSpanElement | undefined
  private labelEl: HTMLSpanElement | undefined
  private textNode = document.createTextNode('')
  private observer: MutationObserver | undefined
  private stopI18n: (() => void) | undefined

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('span')
      this.root.className = 'status-dot'
      this.indicator = document.createElement('span')
      this.indicator.className = 'status-dot-indicator'
      this.indicator.setAttribute('aria-hidden', 'true')
      this.labelEl = document.createElement('span')
      this.labelEl.className = 'status-dot-label'
      this.labelEl.append(this.textNode)
      this.root.append(this.indicator, this.labelEl)
      this.append(this.root)
    }
    this.observer?.disconnect()
    this.observer = new MutationObserver(() => this.patch())
    this.observer.observe(this, { childList: true, characterData: true, subtree: true })
    this.patch()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.patch())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.observer?.disconnect()
  }

  attributeChangedCallback() {
    if (this.isConnected && this.root) this.patch()
  }

  private patch() {
    // Move any user-supplied text/elements into the label container.
    for (const node of [...this.childNodes]) {
      if (node === this.root) continue
      this.labelEl!.append(node)
    }
    const liveAttr = this.getAttribute('live')
    const live: StatusDotLive = liveAttr === 'assertive'
      ? 'assertive'
      : liveAttr === 'polite' || (this.hasAttribute('live') && liveAttr !== 'false')
        ? 'polite'
        : false
    const disableAnimation = this.hasAttribute('disable-animation') && this.getAttribute('disable-animation') !== 'false'
    const pulse = this.hasAttribute('pulse') && this.getAttribute('pulse') !== 'false'
    const view = resolveStatusDot({
      status: (this.getAttribute('status') as StatusDotStatus | null) ?? undefined,
      label: this.getAttribute('label') ?? undefined,
      size: (this.getAttribute('size') as Size | null) ?? undefined,
      pulse,
      live,
      disableAnimation,
      i18n: getElementI18n(this),
    })

    const hasUserNodes = [...this.labelEl!.childNodes].some(
      node => node !== this.textNode && (node.nodeType === Node.ELEMENT_NODE || Boolean(node.textContent?.trim())),
    )
    const fallbackText = hasUserNodes ? '' : view.label
    if (this.textNode.data !== fallbackText) this.textNode.data = fallbackText

    const root = this.root!
    root.dataset.status = view.status
    root.dataset.tone = view.tone
    root.dataset.shape = view.shape
    root.dataset.size = this.getAttribute('size') ?? 'md'
    if (view.pulse) root.dataset.pulse = ''
    else delete root.dataset.pulse
    if (disableAnimation) root.dataset.disableAnimation = ''
    else delete root.dataset.disableAnimation
    if (view.role) root.setAttribute('role', view.role)
    else root.removeAttribute('role')
    if (view.ariaLive) root.setAttribute('aria-live', view.ariaLive)
    else root.removeAttribute('aria-live')
  }
}
