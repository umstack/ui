import '@umstack/core/css/result-page'
import {
  connectResultPage,
  resolveErrorPage,
  resolveResultPage,
  type ErrorPageCode,
  type ErrorPageLabels,
  type ErrorPageOptions,
  type ResultHeadingLevel,
  type ResultPageView,
  type ResultStatus,
} from '@umstack/core'
import { setAttr } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

let resultPageId = 0

function renderSvgIcon(paths: readonly string[]): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  for (const d of paths) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', d)
    svg.append(path)
  }
  return svg
}

abstract class UmResultBase extends HTMLElement {
  protected root: HTMLElement | undefined
  private iconEl = document.createElement('div')
  private defaultIconEl = document.createElement('span')
  private codeEl = document.createElement('span')
  private bodyEl = document.createElement('div')
  private titleEl: HTMLElement = document.createElement('h2')
  private descEl = document.createElement('p')
  private detailsEl = document.createElement('p')
  private actionsEl = document.createElement('div')
  private observer: MutationObserver | undefined
  private idPrefix = ''
  private stop: (() => void) | undefined
  private stopI18n: (() => void) | undefined

  protected abstract resolveView(): ResultPageView
  protected pageEvents(): Pick<ErrorPageOptions, 'code' | 'onReconnect'> { return {} }

  private get focusTitle() { return this.hasAttribute('focus-title') && this.getAttribute('focus-title') !== 'false' }

  connectedCallback() {
    if (!this.root) {
      this.idPrefix = `um-result-page-${++resultPageId}`
      this.root = document.createElement('section')
      this.root.className = 'result-page'
      this.iconEl.className = 'result-page-icon'
      this.iconEl.setAttribute('aria-hidden', 'true')
      this.iconEl.append(this.defaultIconEl)
      this.codeEl.className = 'result-page-code'
      this.bodyEl.className = 'result-page-body'
      this.titleEl.className = 'result-page-title'
      this.titleEl.id = `${this.idPrefix}-title`
      this.descEl.className = 'result-page-description'
      this.descEl.id = `${this.idPrefix}-description`
      this.detailsEl.className = 'result-page-details'
      this.actionsEl.className = 'result-page-actions'
      this.bodyEl.append(this.titleEl, this.descEl, this.detailsEl)
      this.root.append(this.iconEl, this.codeEl, this.bodyEl, this.actionsEl)
      this.append(this.root)
    }
    this.observer?.disconnect()
    this.observer = new MutationObserver(() => this.patch())
    this.observer.observe(this, { childList: true, attributes: true, attributeFilter: ['slot'] })
    this.patch()
    this.stop?.()
    this.stop = connectResultPage(this.root, () => ({
      ...this.pageEvents(),
      focusTitle: this.focusTitle,
    }))
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.patch())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.observer?.disconnect()
    this.stop?.()
    this.stop = undefined
  }

  attributeChangedCallback() {
    if (this.isConnected && this.root) this.patch()
  }

  protected patch() {
    for (const node of [...this.childNodes]) {
      if (node === this.root) continue
      const slot = node instanceof Element ? node.getAttribute('slot') : null
      const target = slot === 'icon' ? this.iconEl : this.actionsEl
      if (node.parentNode !== target) target.append(node)
    }

    const view = this.resolveView()
    const tagName = `h${view.headingLevel}`
    if (this.titleEl.localName !== tagName) {
      const next = document.createElement(tagName)
      next.className = 'result-page-title'
      next.id = this.titleEl.id
      this.titleEl.replaceWith(next)
      this.titleEl = next
    }

    const hasCustomIcon = [...this.iconEl.children].some(child => child !== this.defaultIconEl)
    if (hasCustomIcon) {
      this.defaultIconEl.hidden = true
    } else {
      this.defaultIconEl.hidden = false
      this.defaultIconEl.replaceChildren(renderSvgIcon(view.iconPaths))
    }

    this.codeEl.textContent = view.code ?? ''
    this.codeEl.hidden = !view.code
    this.titleEl.textContent = view.title
    this.descEl.textContent = view.description ?? ''
    this.descEl.hidden = !view.description
    this.detailsEl.textContent = view.details ?? ''
    this.detailsEl.hidden = !view.details

    const hasActions = this.actionsEl.children.length > 0 || Boolean(this.actionsEl.textContent?.trim())
    this.actionsEl.hidden = !hasActions

    const root = this.root!
    root.dataset.status = view.status
    root.dataset.tone = view.tone
    root.dataset.size = view.size
    root.dataset.variant = view.variant
    setAttr(this.titleEl, 'tabindex', this.focusTitle ? '-1' : null)

    root.setAttribute('aria-labelledby', this.titleEl.id)
    if (view.description) root.setAttribute('aria-describedby', this.descEl.id)
    else root.removeAttribute('aria-describedby')
    if (view.role) root.setAttribute('role', view.role)
    else root.removeAttribute('role')
  }
}

export class UmResultPage extends UmResultBase {
  static observedAttributes = [
    'status', 'title', 'description', 'code', 'details',
    'heading-level', 'size', 'variant', 'live', 'focus-title',
  ]

  protected resolveView(): ResultPageView {
    const headingRaw = Number(this.getAttribute('heading-level'))
    return resolveResultPage({
      status: (this.getAttribute('status') as ResultStatus | null) ?? undefined,
      title: this.getAttribute('title') ?? undefined,
      description: this.getAttribute('description') ?? undefined,
      code: this.getAttribute('code') ?? undefined,
      details: this.getAttribute('details') ?? undefined,
      headingLevel: (headingRaw >= 1 && headingRaw <= 6 ? headingRaw : undefined) as ResultHeadingLevel | undefined,
      size: this.getAttribute('size') === 'compact' ? 'compact' : 'default',
      variant: this.getAttribute('variant') === 'card' ? 'card' : 'plain',
      live: this.hasAttribute('live') && this.getAttribute('live') !== 'false',
      i18n: getElementI18n(this),
    })
  }
}

export class UmErrorPage extends UmResultBase {
  static observedAttributes = [
    'code', 'title', 'description', 'details', 'reference-id',
    'heading-level', 'size', 'variant', 'focus-title',
  ]

  private _labels: ErrorPageLabels | undefined
  private _onReconnect: (() => void) | undefined

  /** The browser reports that the connection is back. Only for `code="offline"`; also sent as `um-reconnect`. */
  get onReconnect(): (() => void) | undefined { return this._onReconnect }
  set onReconnect(fn: (() => void) | undefined) { this._onReconnect = fn }

  get labels(): ErrorPageLabels | undefined { return this._labels }
  set labels(next: ErrorPageLabels | undefined) { this._labels = next; if (this.isConnected && this.root) this.patch() }

  protected override pageEvents() {
    return {
      code: (this.getAttribute('code') as ErrorPageCode | null) ?? undefined,
      onReconnect: () => {
        this._onReconnect?.()
        this.dispatchEvent(new CustomEvent('um-reconnect', { bubbles: true, composed: true }))
      },
    }
  }

  protected resolveView(): ResultPageView {
    const headingRaw = Number(this.getAttribute('heading-level'))
    return resolveErrorPage({
      code: (this.getAttribute('code') as ErrorPageCode | null) ?? undefined,
      title: this.getAttribute('title') ?? undefined,
      description: this.getAttribute('description') ?? undefined,
      details: this.getAttribute('details') ?? undefined,
      referenceId: this.getAttribute('reference-id') ?? undefined,
      headingLevel: (headingRaw >= 1 && headingRaw <= 6 ? headingRaw : undefined) as ResultHeadingLevel | undefined,
      size: this.getAttribute('size') === 'compact' ? 'compact' : 'default',
      variant: this.getAttribute('variant') === 'card' ? 'card' : 'plain',
      labels: this._labels,
      i18n: getElementI18n(this),
    })
  }
}
