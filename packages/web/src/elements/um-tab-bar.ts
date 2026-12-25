import {
  buildTabBarView,
  computeTabBarOverflow,
  nextTabAfterClose,
  reorderTabBarItems,
  resolveTabBarValue,
  TabBarController,
  type TabBarItem,
  type TabBarLabels,
  type TabBarOptions,
  type TabBarOverflowMode,
  type TabBarOverflowSplit,
  type TabBarReorderEvent,
} from '@umstack/core'
import '@umstack/core/css/tab-bar'

export { nextTabAfterClose, reorderTabBarItems }
export type { TabBarItem, TabBarLabels, TabBarOptions, TabBarOverflowMode, TabBarReorderEvent }

function parseItems(raw: string | null): TabBarItem[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (entry): entry is TabBarItem =>
        Boolean(entry && typeof entry === 'object' && typeof entry.value === 'string' && typeof entry.label === 'string'),
    )
  } catch {
    return []
  }
}

function createIcon(pathD: string): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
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

export class UmTabBar extends HTMLElement {
  static observedAttributes = [
    'items', 'label', 'value', 'default-value', 'overflow', 'max-visible',
    'closable', 'addable', 'reorderable',
  ]

  private _items: readonly TabBarItem[] = []
  private _labels: Partial<TabBarLabels> | undefined
  private _internalValue: string | undefined
  private _split: TabBarOverflowSplit | undefined
  private _menuOpen = false
  private _initialized = false
  private _root: HTMLElement | undefined
  private _controller: TabBarController | undefined

  get items(): readonly TabBarItem[] {
    return this._items
  }

  set items(value: readonly TabBarItem[]) {
    this._items = Array.isArray(value) ? value : []
    this._split = undefined
    if (this.isConnected) this._render()
  }

  get labels(): Partial<TabBarLabels> | undefined {
    return this._labels
  }

  set labels(value: Partial<TabBarLabels> | undefined) {
    this._labels = value
    if (this.isConnected) this._render()
  }

  connectedCallback() {
    if (!this._initialized) {
      this._initialized = true
      this._internalValue = this.getAttribute('default-value') ?? undefined
      if (this._items.length === 0 && this.hasAttribute('items')) {
        this._items = parseItems(this.getAttribute('items'))
      }
    }
    this._render()
  }

  disconnectedCallback() {
    this._controller?.disconnect()
    this._controller = undefined
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (name === 'items') {
      this._items = parseItems(newValue)
      this._split = undefined
    }
    if (name === 'max-visible' || name === 'overflow') this._split = undefined
    if (name === 'value' && newValue === null && oldValue !== null) this._internalValue = oldValue
    if (this.isConnected) this._render()
  }

  private _options(): TabBarOptions {
    const rawMax = this.getAttribute('max-visible')
    const maxVisible = rawMax !== null && rawMax !== '' && Number.isFinite(Number(rawMax)) ? Number(rawMax) : undefined
    const overflow = (this.getAttribute('overflow') as TabBarOverflowMode | null) ?? 'more'
    return {
      items: this._items,
      label: this.getAttribute('label') ?? 'Tabs',
      value: this.getAttribute('value') ?? undefined,
      defaultValue: this.getAttribute('default-value') ?? undefined,
      overflow,
      maxVisible,
      closable: this.hasAttribute('closable'),
      addable: this.hasAttribute('addable'),
      reorderable: this.hasAttribute('reorderable'),
      labels: this._labels,
    }
  }

  private _select(item: TabBarItem, event?: Event) {
    if (item.disabled) {
      event?.preventDefault()
      return
    }
    if (!this.hasAttribute('value')) this._internalValue = item.value
    this._controller?.setMenuOpen(false, false)
    this._menuOpen = false
    this._syncActive()
    this._syncMenuOpen()
    this.dispatchEvent(new CustomEvent('um-select', { detail: { value: item.value, item, originalEvent: event }, bubbles: true }))
  }

  private _syncActive() {
    if (!this._root) return
    const options = this._options()
    const active = resolveTabBarValue(options.items, options.value, this._internalValue)
    let overflowHasActive = false

    for (const entry of this._root.querySelectorAll<HTMLElement>('.tab-bar-entry')) {
      const isActive = entry.dataset.value === active && entry.querySelector('.tab-bar-tab')?.getAttribute('data-disabled') !== 'true'
      if (isActive) entry.dataset.active = 'true'
      else delete entry.dataset.active
    }
    for (const tab of this._root.querySelectorAll<HTMLElement>('.tab-bar-tab')) {
      const disabled = tab.dataset.disabled === 'true'
      const isActive = !disabled && tab.dataset.value === active
      if (isActive) tab.dataset.active = 'true'
      else delete tab.dataset.active
      if (tab.tagName === 'A') {
        if (isActive) tab.setAttribute('aria-current', 'page')
        else tab.removeAttribute('aria-current')
      } else {
        tab.setAttribute('aria-selected', String(isActive))
        tab.tabIndex = isActive ? 0 : -1
      }
    }
    for (const menuItem of this._root.querySelectorAll<HTMLElement>('.tab-bar-more-item')) {
      const disabled = menuItem.dataset.disabled === 'true'
      const isActive = !disabled && menuItem.dataset.value === active
      if (isActive) {
        overflowHasActive = true
        menuItem.dataset.active = 'true'
        if (menuItem.tagName === 'A') menuItem.setAttribute('aria-current', 'page')
      } else {
        delete menuItem.dataset.active
        if (menuItem.tagName === 'A') menuItem.removeAttribute('aria-current')
      }
    }
    const trigger = this._root.querySelector<HTMLButtonElement>('.tab-bar-more-trigger')
    if (trigger) {
      if (overflowHasActive) trigger.dataset.hasActive = 'true'
      else delete trigger.dataset.hasActive
    }
  }

  private _close(item: TabBarItem) {
    const active = resolveTabBarValue(this._items, this.getAttribute('value') ?? undefined, this._internalValue)
    if (!this.hasAttribute('value')) {
      this._internalValue = nextTabAfterClose(this._items, item.value, active)
    }
    this.dispatchEvent(new CustomEvent('um-close', { detail: { value: item.value, item }, bubbles: true }))
  }

  private _reorder(fromIndex: number, toIndex: number) {
    const item = this._items[fromIndex]
    if (!item) return
    const detail: TabBarReorderEvent = { value: item.value, fromIndex, toIndex }
    this.dispatchEvent(new CustomEvent('um-reorder', { detail, bubbles: true }))
  }

  private _render() {
    const options = this._options()
    const split = this._split ?? computeTabBarOverflow(options.items.length, {
      overflow: options.overflow,
      maxVisible: options.maxVisible,
    })
    const active = resolveTabBarValue(options.items, options.value, this._internalValue)
    const view = buildTabBarView(options, active, split)

    const wantTag = view.isLinkNav ? 'NAV' : 'DIV'
    if (!this._root || this._root.tagName !== wantTag) {
      this._controller?.disconnect()
      const root = document.createElement(view.isLinkNav ? 'nav' : 'div')
      root.className = 'tab-bar'
      this._root = root
      this.replaceChildren(root)
      this._controller = new TabBarController({
        root,
        getOptions: () => this._options(),
        onOverflowChange: nextSplit => {
          this._split = nextSplit
          this._render()
        },
        onMenuOpenChange: open => {
          this._menuOpen = open
          this._syncMenuOpen()
        },
        requestSelect: (item, event) => this._select(item, event),
        requestClose: item => this._close(item),
        requestReorder: (from, to) => this._reorder(from, to),
      })
      this._controller.connect()
    }

    const root = this._root!
    root.dataset.overflow = options.overflow ?? 'more'
    if (view.isLinkNav) root.setAttribute('aria-label', options.label ?? 'Tabs')
    else root.removeAttribute('aria-label')

    const list = document.createElement('div')
    list.className = 'tab-bar-list'
    if (!view.isLinkNav) {
      list.setAttribute('role', 'tablist')
      list.setAttribute('aria-label', options.label ?? 'Tabs')
    }

    for (const entry of view.visible) {
      const wrap = document.createElement('div')
      wrap.className = 'tab-bar-entry'
      wrap.dataset.value = entry.item.value
      wrap.dataset.index = String(entry.index)
      if (entry.active) wrap.dataset.active = 'true'
      if (options.reorderable && !entry.disabled) wrap.draggable = true

      const isLink = entry.item.href !== undefined
      const control = document.createElement(isLink ? 'a' : 'button')
      control.className = 'tab-bar-tab'
      control.dataset.value = entry.item.value
      if (entry.active) control.dataset.active = 'true'
      if (entry.disabled) control.dataset.disabled = 'true'

      if (isLink) {
        const a = control as HTMLAnchorElement
        if (entry.href) a.href = entry.href
        if (entry.active) a.setAttribute('aria-current', 'page')
        if (entry.disabled) {
          a.setAttribute('aria-disabled', 'true')
          a.tabIndex = -1
        }
      } else {
        const btn = control as HTMLButtonElement
        btn.type = 'button'
        btn.setAttribute('role', 'tab')
        btn.setAttribute('aria-selected', String(entry.active))
        btn.tabIndex = entry.active ? 0 : -1
        if (entry.disabled) {
          btn.disabled = true
          btn.setAttribute('aria-disabled', 'true')
        }
      }
      control.appendChild(document.createTextNode(entry.item.label))
      if (entry.item.badge !== undefined && entry.item.badge !== '') {
        const badge = document.createElement('span')
        badge.className = 'tab-bar-badge'
        badge.textContent = String(entry.item.badge)
        control.appendChild(badge)
      }
      control.addEventListener('click', event => this._select(entry.item, event))
      wrap.appendChild(control)

      if (entry.closable) {
        const closeBtn = document.createElement('button')
        closeBtn.type = 'button'
        closeBtn.className = 'tab-bar-close'
        closeBtn.setAttribute('aria-label', view.labels.close(entry.item.label))
        closeBtn.appendChild(createIcon('M18 6L6 18M6 6l12 12'))
        closeBtn.addEventListener('click', event => {
          event.stopPropagation()
          this._close(entry.item)
          this._controller?.announceClose(entry.item)
        })
        wrap.appendChild(closeBtn)
      }
      list.appendChild(wrap)
    }

    const parts: HTMLElement[] = [list]

    if (view.overflow.length > 0) {
      const more = document.createElement('div')
      more.className = 'tab-bar-more'

      const trigger = document.createElement('button')
      trigger.type = 'button'
      trigger.className = 'tab-bar-more-trigger'
      trigger.setAttribute('aria-haspopup', 'menu')
      trigger.setAttribute('aria-expanded', String(this._menuOpen))
      if (view.overflowHasActive) trigger.dataset.hasActive = 'true'
      trigger.textContent = view.labels.moreCount(view.overflow.length)
      trigger.addEventListener('click', () => {
        const next = !this._menuOpen
        this._controller?.setMenuOpen(next, false)
        if (next) queueMicrotask(() => this._controller?.focusMenuItem(0))
      })

      const menu = document.createElement('div')
      menu.className = 'tab-bar-more-menu'
      menu.setAttribute('role', 'menu')
      menu.setAttribute('aria-label', view.labels.moreMenu)
      menu.hidden = !this._menuOpen

      for (const entry of view.overflow) {
        const row = document.createElement('div')
        row.className = 'tab-bar-more-row'
        const isLink = entry.item.href !== undefined
        const itemEl = document.createElement(isLink ? 'a' : 'button')
        itemEl.className = 'tab-bar-more-item'
        itemEl.setAttribute('role', 'menuitem')
        itemEl.dataset.value = entry.item.value
        itemEl.tabIndex = -1
        if (entry.active) itemEl.dataset.active = 'true'
        if (entry.disabled) {
          itemEl.dataset.disabled = 'true'
          itemEl.setAttribute('aria-disabled', 'true')
        }
        if (isLink) {
          const a = itemEl as HTMLAnchorElement
          if (entry.href) a.href = entry.href
          if (entry.active) a.setAttribute('aria-current', 'page')
        } else {
          const btn = itemEl as HTMLButtonElement
          btn.type = 'button'
          btn.disabled = entry.disabled
        }
        itemEl.textContent = entry.item.label
        itemEl.addEventListener('click', event => this._select(entry.item, event))
        row.appendChild(itemEl)

        if (entry.closable) {
          const closeBtn = document.createElement('button')
          closeBtn.type = 'button'
          closeBtn.className = 'tab-bar-close'
          closeBtn.setAttribute('aria-label', view.labels.close(entry.item.label))
          closeBtn.appendChild(createIcon('M18 6L6 18M6 6l12 12'))
          closeBtn.addEventListener('click', event => {
            event.stopPropagation()
            this._close(entry.item)
            this._controller?.announceClose(entry.item)
          })
          row.appendChild(closeBtn)
        }
        menu.appendChild(row)
      }

      more.append(trigger, menu)
      parts.push(more)
    }

    if (options.addable) {
      const addBtn = document.createElement('button')
      addBtn.type = 'button'
      addBtn.className = 'tab-bar-add'
      addBtn.setAttribute('aria-label', view.labels.add)
      addBtn.appendChild(createIcon('M12 5v14M5 12h14'))
      addBtn.addEventListener('click', () => {
        this.dispatchEvent(new CustomEvent('um-add', { bubbles: true }))
      })
      parts.push(addBtn)
    }

    root.replaceChildren(...parts)
  }

  private _syncMenuOpen() {
    if (!this._root) return
    const trigger = this._root.querySelector<HTMLButtonElement>('.tab-bar-more-trigger')
    const menu = this._root.querySelector<HTMLElement>('.tab-bar-more-menu')
    if (trigger) trigger.setAttribute('aria-expanded', String(this._menuOpen))
    if (menu) menu.hidden = !this._menuOpen
  }
}
