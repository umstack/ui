import {
  buildHelpPanelView,
  HelpPanelController,
  type HelpPanelArticle,
  type HelpPanelContext,
  type HelpPanelLabels,
  type HelpPanelLink,
  type HelpPanelMode,
  type HelpPanelOptions,
  type HelpPanelShortcut,
} from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/help-panel'

export type {
  HelpPanelArticle,
  HelpPanelContext,
  HelpPanelLabels,
  HelpPanelLink,
  HelpPanelMode,
  HelpPanelOptions,
  HelpPanelShortcut,
}

function parseContexts(raw: string | null): HelpPanelContext[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export class UmHelpPanel extends HTMLElement {
  static observedAttributes = ['contexts', 'page-key', 'open', 'default-open', 'mode', 'label']

  private _contexts: readonly HelpPanelContext[] = []
  private _labels: Partial<HelpPanelLabels> | undefined
  private _internalOpen = true
  private _query = ''
  private _scope: 'current' | 'all' = 'current'
  private _initialized = false
  private _aside: HTMLElement | undefined
  private _headerTitle: HTMLHeadingElement | undefined
  private _headerSummary: HTMLParagraphElement | undefined
  private _closeBtn: HTMLButtonElement | undefined
  private _searchInput: HTMLInputElement | undefined
  private _currentBtn: HTMLButtonElement | undefined
  private _allBtn: HTMLButtonElement | undefined
  private _body: HTMLDivElement | undefined
  private _controller: HelpPanelController | undefined
  private _stopI18n: (() => void) | undefined

  get contexts(): readonly HelpPanelContext[] { return this._contexts }
  set contexts(value: readonly HelpPanelContext[]) {
    this._contexts = Array.isArray(value) ? value : []
    if (this.isConnected && this._aside) this._render()
  }

  get labels(): Partial<HelpPanelLabels> | undefined { return this._labels }
  set labels(value: Partial<HelpPanelLabels> | undefined) {
    this._labels = value
    if (this.isConnected && this._aside) this._render()
  }

  private get _isOpen(): boolean {
    if (this.hasAttribute('open')) return this.getAttribute('open') !== 'false'
    return this._internalOpen
  }

  connectedCallback() {
    if (!this._initialized) {
      this._initialized = true
      const def = this.getAttribute('default-open')
      this._internalOpen = def === null ? true : def !== 'false'
      if (this._contexts.length === 0 && this.hasAttribute('contexts')) {
        this._contexts = parseContexts(this.getAttribute('contexts'))
      }
    }
    if (!this._aside) this._buildDom()
    this._controller?.disconnect()
    this._controller = new HelpPanelController({
      root: this._aside!,
      getOpen: () => this._isOpen,
      requestClose: () => this._setOpen(false),
    })
    this._controller.connect()
    this._render()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._controller?.disconnect()
    this._controller = undefined
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (name === 'contexts') this._contexts = parseContexts(newValue)
    if (name === 'open' && newValue === null && oldValue !== null) this._internalOpen = oldValue !== 'false'
    if (this.isConnected && this._aside) this._render()
  }

  private _setOpen(next: boolean) {
    if (!this.hasAttribute('open')) {
      this._internalOpen = next
      if (this._aside) this._aside.hidden = !next
    }
    this.dispatchEvent(new CustomEvent('um-open-change', { detail: { open: next }, bubbles: true }))
  }

  private _buildDom() {
    const aside = document.createElement('aside')
    aside.className = 'help-panel'

    const header = document.createElement('div')
    header.className = 'help-panel-header'
    const titleWrap = document.createElement('div')
    titleWrap.className = 'help-panel-title-wrap'
    const title = document.createElement('h2')
    title.className = 'help-panel-title'
    const summary = document.createElement('p')
    summary.className = 'help-panel-summary'
    titleWrap.append(title, summary)

    const closeBtn = document.createElement('button')
    closeBtn.type = 'button'
    closeBtn.className = 'help-panel-close'
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('fill', 'none')
    svg.setAttribute('stroke', 'currentColor')
    svg.setAttribute('stroke-width', '2')
    svg.setAttribute('aria-hidden', 'true')
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', 'M18 6L6 18M6 6l12 12')
    svg.appendChild(path)
    closeBtn.appendChild(svg)
    closeBtn.addEventListener('click', () => this._setOpen(false))

    header.append(titleWrap, closeBtn)

    const controls = document.createElement('div')
    controls.className = 'help-panel-controls'
    const search = document.createElement('input')
    search.type = 'search'
    search.className = 'help-panel-search'
    search.addEventListener('input', () => {
      this._query = search.value
      this._renderBody()
    })

    const scopeBar = document.createElement('div')
    scopeBar.className = 'help-panel-scope'
    const currentBtn = document.createElement('button')
    currentBtn.type = 'button'
    currentBtn.className = 'help-panel-scope-btn'
    currentBtn.addEventListener('click', () => { this._scope = 'current'; this._renderBody() })
    const allBtn = document.createElement('button')
    allBtn.type = 'button'
    allBtn.className = 'help-panel-scope-btn'
    allBtn.addEventListener('click', () => { this._scope = 'all'; this._renderBody() })
    scopeBar.append(currentBtn, allBtn)
    controls.append(search, scopeBar)

    const body = document.createElement('div')
    body.className = 'help-panel-body'

    aside.append(header, controls, body)
    this._aside = aside
    this._headerTitle = title
    this._headerSummary = summary
    this._closeBtn = closeBtn
    this._searchInput = search
    this._currentBtn = currentBtn
    this._allBtn = allBtn
    this._body = body
    this.replaceChildren(aside)
  }

  private _render() {
    const view = buildHelpPanelView(
      { contexts: this._contexts, pageKey: this.getAttribute('page-key') || '', labels: this._labels, i18n: getElementI18n(this) },
      this._query,
      this._scope,
    )
    this._aside!.hidden = !this._isOpen
    this._aside!.dataset.mode = this.getAttribute('mode') || 'inline'
    this._aside!.setAttribute('aria-label', this.getAttribute('label') || view.labels.panel)
    this._headerTitle!.textContent = view.context?.title ?? view.labels.panel
    this._headerSummary!.textContent = view.context?.summary ?? ''
    this._headerSummary!.hidden = !view.context?.summary
    this._closeBtn!.setAttribute('aria-label', view.labels.close)
    this._searchInput!.setAttribute('aria-label', view.labels.search)
    this._searchInput!.placeholder = view.labels.searchPlaceholder
    this._currentBtn!.textContent = view.labels.currentPage
    this._allBtn!.textContent = view.labels.allTopics
    this._controller?.syncContext(view.context, view.labels)
    this._renderBody()
  }

  private _renderBody() {
    const view = buildHelpPanelView(
      { contexts: this._contexts, pageKey: this.getAttribute('page-key') || '', labels: this._labels, i18n: getElementI18n(this) },
      this._query,
      this._scope,
    )
    this._currentBtn!.setAttribute('aria-pressed', String(this._scope === 'current' && !view.isSearching))
    this._allBtn!.setAttribute('aria-pressed', String(this._scope === 'all' || view.isSearching))

    const sections: HTMLElement[] = []
    if (view.articles.length === 0) {
      const empty = document.createElement('p')
      empty.className = 'help-panel-empty'
      empty.textContent = view.labels.empty
      sections.push(empty)
    } else {
      const list = document.createElement('div')
      list.className = 'help-panel-articles'
      for (const article of view.articles) {
        const details = document.createElement('details')
        details.className = 'help-panel-article'
        if (article.defaultOpen || view.isSearching) details.open = true
        const summary = document.createElement('summary')
        summary.className = 'help-panel-article-summary'
        summary.appendChild(document.createTextNode(article.title))
        if (article.contextTitle) {
          const ctxSpan = document.createElement('span')
          ctxSpan.className = 'help-panel-article-context'
          ctxSpan.textContent = article.contextTitle
          summary.appendChild(ctxSpan)
        }
        const p = document.createElement('p')
        p.className = 'help-panel-article-body'
        p.textContent = article.body
        details.append(summary, p)
        list.appendChild(details)
      }
      sections.push(list)
    }

    if (view.links.length > 0 && !view.isSearching) {
      const wrap = document.createElement('div')
      const h = document.createElement('p')
      h.className = 'help-panel-section-heading'
      h.textContent = view.labels.linksHeading
      const ul = document.createElement('ul')
      ul.className = 'help-panel-links'
      for (const link of view.links) {
        const li = document.createElement('li')
        const a = document.createElement('a')
        a.className = 'help-panel-link'
        a.href = link.href
        if (link.external) {
          a.target = '_blank'
          a.rel = 'noopener noreferrer'
        }
        a.textContent = link.label
        li.appendChild(a)
        ul.appendChild(li)
      }
      wrap.append(h, ul)
      sections.push(wrap)
    }

    if (view.shortcuts.length > 0 && !view.isSearching) {
      const wrap = document.createElement('div')
      const h = document.createElement('p')
      h.className = 'help-panel-section-heading'
      h.textContent = view.labels.shortcutsHeading
      const ul = document.createElement('ul')
      ul.className = 'help-panel-shortcuts'
      for (const sc of view.shortcuts) {
        const li = document.createElement('li')
        li.className = 'help-panel-shortcut'
        const span = document.createElement('span')
        span.textContent = sc.label
        const kbd = document.createElement('kbd')
        kbd.className = 'help-panel-kbd'
        kbd.textContent = sc.keys
        li.append(span, kbd)
        ul.appendChild(li)
      }
      wrap.append(h, ul)
      sections.push(wrap)
    }

    this._body!.replaceChildren(...sections)
  }
}
