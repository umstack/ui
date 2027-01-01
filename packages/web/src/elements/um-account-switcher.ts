import {
  acceptsSelection,
  AccountSwitcherController,
  buildAccountSwitcherView,
  resolveAccountSwitcherValue,
  type AccountSwitcherAction,
  type AccountSwitcherItem,
  type AccountSwitcherLabels,
  type AccountSwitcherOptions,
} from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/account-switcher'

export type { AccountSwitcherAction, AccountSwitcherItem, AccountSwitcherLabels, AccountSwitcherOptions }

function parseJson<T>(raw: string | null): T[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function createSvg(pathD: string, className: string): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', className)
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', pathD)
  svg.appendChild(path)
  return svg
}

export class UmAccountSwitcher extends HTMLElement {
  static observedAttributes = ['items', 'actions', 'value', 'default-value', 'label', 'searchable']

  private _items: readonly AccountSwitcherItem[] = []
  private _actions: readonly AccountSwitcherAction[] = []
  private _labels: Partial<AccountSwitcherLabels> | undefined
  private _internalValue: string | undefined
  private _open = false
  private _query = ''
  private _initialized = false
  private _root: HTMLDivElement | undefined
  private _trigger: HTMLButtonElement | undefined
  private _panel: HTMLDivElement | undefined
  private _searchInput: HTMLInputElement | undefined
  private _body: HTMLDivElement | undefined
  private _controller: AccountSwitcherController | undefined
  private _stopI18n: (() => void) | undefined

  get items(): readonly AccountSwitcherItem[] { return this._items }
  set items(value: readonly AccountSwitcherItem[]) {
    this._items = Array.isArray(value) ? value : []
    if (this.isConnected && this._root) this._render()
  }

  get actions(): readonly AccountSwitcherAction[] { return this._actions }
  set actions(value: readonly AccountSwitcherAction[]) {
    this._actions = Array.isArray(value) ? value : []
    if (this.isConnected && this._root) this._render()
  }

  get labels(): Partial<AccountSwitcherLabels> | undefined { return this._labels }
  set labels(value: Partial<AccountSwitcherLabels> | undefined) {
    this._labels = value
    if (this.isConnected && this._root) this._render()
  }

  connectedCallback() {
    if (!this._initialized) {
      this._initialized = true
      this._internalValue = this.getAttribute('default-value') ?? undefined
      if (this._items.length === 0 && this.hasAttribute('items')) this._items = parseJson<AccountSwitcherItem>(this.getAttribute('items'))
      if (this._actions.length === 0 && this.hasAttribute('actions')) this._actions = parseJson<AccountSwitcherAction>(this.getAttribute('actions'))
    }
    if (!this._root) this._buildDom()
    this._controller?.disconnect()
    this._controller = new AccountSwitcherController({
      root: this._root!,
      onOpenChange: open => {
        this._open = open
        if (!open) {
          this._query = ''
          if (this._searchInput) this._searchInput.value = ''
        }
        this._syncOpen()
        this._renderBody()
      },
      getLabels: () => buildAccountSwitcherView(this._options(), this._activeValue(), this._query).labels,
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
    if (name === 'items') this._items = parseJson<AccountSwitcherItem>(newValue)
    if (name === 'actions') this._actions = parseJson<AccountSwitcherAction>(newValue)
    if (name === 'value' && newValue === null && oldValue !== null) this._internalValue = oldValue
    if (this.isConnected && this._root) this._render()
  }

  private _options(): AccountSwitcherOptions {
    const searchableAttr = this.getAttribute('searchable')
    return {
      items: this._items,
      actions: this._actions,
      value: this.getAttribute('value') ?? undefined,
      defaultValue: this.getAttribute('default-value') ?? undefined,
      label: this.getAttribute('label') || undefined,
      searchable: searchableAttr === null ? undefined : searchableAttr !== 'false',
      labels: this._labels,
      i18n: getElementI18n(this),
    }
  }

  private _activeValue(): string | undefined {
    return resolveAccountSwitcherValue(this._items, this.getAttribute('value') ?? undefined, this._internalValue)
  }

  private _buildDom() {
    const root = document.createElement('div')
    root.className = 'account-switcher'

    const trigger = document.createElement('button')
    trigger.type = 'button'
    trigger.className = 'account-switcher-trigger'
    trigger.setAttribute('aria-expanded', 'false')
    trigger.addEventListener('click', () => this._controller?.setOpen(!this._open, false))

    const panel = document.createElement('div')
    panel.className = 'account-switcher-panel'
    panel.setAttribute('role', 'group')
    panel.hidden = true

    const search = document.createElement('input')
    search.type = 'search'
    search.className = 'account-switcher-search'
    search.addEventListener('input', () => {
      this._query = search.value
      this._renderBody()
    })

    const body = document.createElement('div')
    body.className = 'account-switcher-body'
    panel.append(search, body)

    root.append(trigger, panel)
    this._root = root
    this._trigger = trigger
    this._panel = panel
    this._searchInput = search
    this._body = body
    this.replaceChildren(root)
  }

  private _syncOpen() {
    if (!this._trigger || !this._panel) return
    this._trigger.setAttribute('aria-expanded', String(this._open))
    this._panel.hidden = !this._open
  }

  private _render() {
    const view = buildAccountSwitcherView(this._options(), this._activeValue(), this._query)
    this._trigger!.setAttribute('aria-label', view.triggerLabel)
    this._panel!.setAttribute('aria-label', view.switcherLabel)
    this._searchInput!.hidden = !view.showSearch
    this._searchInput!.setAttribute('aria-label', view.labels.search)
    this._searchInput!.placeholder = view.labels.search

    const avatar = document.createElement('span')
    avatar.className = 'account-switcher-avatar'
    avatar.setAttribute('aria-hidden', 'true')
    if (view.activeItem?.avatar) {
      const img = document.createElement('img')
      img.src = view.activeItem.avatar
      img.alt = ''
      avatar.appendChild(img)
    } else {
      avatar.textContent = view.activeInitials
    }

    const meta = document.createElement('span')
    meta.className = 'account-switcher-meta'
    const name = document.createElement('span')
    name.className = 'account-switcher-name'
    name.textContent = view.activeItem?.name ?? view.switcherLabel
    meta.appendChild(name)
    if (view.activeItem?.subtitle) {
      const sub = document.createElement('span')
      sub.className = 'account-switcher-subtitle'
      sub.textContent = view.activeItem.subtitle
      meta.appendChild(sub)
    }

    this._trigger!.replaceChildren(avatar, meta, createSvg('M6 9l6 6 6-6', 'account-switcher-chevron'))
    this._syncOpen()
    this._renderBody()
  }

  private _renderBody() {
    if (!this._body) return
    const view = buildAccountSwitcherView(this._options(), this._activeValue(), this._query)
    const nodes: HTMLElement[] = []

    if (view.totalMatches === 0) {
      const empty = document.createElement('p')
      empty.className = 'account-switcher-empty'
      empty.textContent = view.labels.empty
      nodes.push(empty)
    } else {
      for (const group of view.groups) {
        const groupEl = document.createElement('div')
        groupEl.className = 'account-switcher-group'
        groupEl.setAttribute('role', 'group')
        if (group.name) {
          groupEl.setAttribute('aria-label', group.name)
          const heading = document.createElement('div')
          heading.className = 'account-switcher-group-label'
          heading.textContent = group.name
          groupEl.appendChild(heading)
        }
        for (const entry of group.items) {
          const isLink = entry.item.href !== undefined
          const control = document.createElement(isLink ? 'a' : 'button')
          control.className = 'account-switcher-option'
          if (entry.active) control.setAttribute('aria-current', 'true')
          control.dataset.value = entry.item.value
          if (entry.active) control.dataset.active = 'true'
          if (entry.disabled) {
            control.dataset.disabled = 'true'
            control.setAttribute('aria-disabled', 'true')
          }
          if (isLink) {
            const a = control as HTMLAnchorElement
            if (entry.href) a.href = entry.href
          } else {
            const btn = control as HTMLButtonElement
            btn.type = 'button'
            btn.disabled = entry.disabled
          }

          const av = document.createElement('span')
          av.className = 'account-switcher-avatar'
          av.setAttribute('aria-hidden', 'true')
          if (entry.item.avatar) {
            const img = document.createElement('img')
            img.src = entry.item.avatar
            img.alt = ''
            av.appendChild(img)
          } else {
            av.textContent = entry.initials
          }

          const meta = document.createElement('span')
          meta.className = 'account-switcher-meta'
          const title = document.createElement('span')
          title.className = 'account-switcher-name'
          title.textContent = entry.item.name
          meta.appendChild(title)
          if (entry.item.subtitle) {
            const sub = document.createElement('span')
            sub.className = 'account-switcher-subtitle'
            sub.textContent = entry.item.subtitle
            meta.appendChild(sub)
          }
          control.append(av, meta)

          if (entry.item.badge) {
            const badge = document.createElement('span')
            badge.className = 'account-switcher-badge'
            badge.textContent = entry.item.badge
            control.appendChild(badge)
          }
          if (entry.active) {
            control.appendChild(createSvg('M20 6L9 17l-5-5', 'account-switcher-check'))
          }

          control.addEventListener('click', event => {
            if (!acceptsSelection(event, entry.disabled)) return
            if (!this.hasAttribute('value')) this._internalValue = entry.item.value
            this._controller?.announceSelection(entry.item.name)
            this._controller?.setOpen(false, false)
            this._render()
            this.dispatchEvent(new CustomEvent('um-select', {
              detail: { value: entry.item.value, item: entry.item, originalEvent: event },
              bubbles: true,
            }))
          })
          groupEl.appendChild(control)
        }
        nodes.push(groupEl)
      }
    }

    if (view.actions.length > 0) {
      const actionsWrap = document.createElement('div')
      actionsWrap.className = 'account-switcher-actions'
      actionsWrap.setAttribute('role', 'group')
      actionsWrap.setAttribute('aria-label', view.labels.actions)
      for (const entry of view.actions) {
        const isLink = entry.action.href !== undefined
        const el = document.createElement(isLink ? 'a' : 'button')
        el.className = 'account-switcher-action'
        el.dataset.action = entry.action.value
        if (entry.disabled) {
          el.dataset.disabled = 'true'
          el.setAttribute('aria-disabled', 'true')
        }
        if (isLink) {
          const a = el as HTMLAnchorElement
          if (entry.href) a.href = entry.href
        } else {
          const btn = el as HTMLButtonElement
          btn.type = 'button'
          btn.disabled = entry.disabled
        }
        el.textContent = entry.action.label
        el.addEventListener('click', event => {
          if (!acceptsSelection(event, entry.disabled)) return
          this._controller?.setOpen(false, false)
          this.dispatchEvent(new CustomEvent('um-action', {
            detail: { value: entry.action.value, action: entry.action, originalEvent: event },
            bubbles: true,
          }))
        })
        actionsWrap.appendChild(el)
      }
      nodes.push(actionsWrap)
    }

    const active = document.activeElement
    const focused = active instanceof HTMLElement && this._body.contains(active) ? active : undefined
    this._body.replaceChildren(...nodes)
    if (!focused) return
    for (const control of this._body.querySelectorAll<HTMLElement>('.account-switcher-option, .account-switcher-action')) {
      if (control.dataset.value === focused.dataset.value && control.dataset.action === focused.dataset.action) control.focus()
    }
  }
}
