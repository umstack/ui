import '@umstack/core/css/overflow-list'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import {
  OverflowListController,
  formatOverflowCount,
  overflowListLabels,
  overflowListStyle,
  partitionOverflowItems,
  type OverflowCollapseFrom,
  type OverflowListItem,
  type OverflowListLabels,
} from '@umstack/core'

export type { OverflowCollapseFrom, OverflowListItem, OverflowListLabels } from '@umstack/core'

function parseNumberAttr(value: string | null): number | undefined {
  if (value === null || value.trim() === '') return undefined
  const num = Number(value)
  return Number.isFinite(num) ? num : undefined
}

export class UmOverflowList extends HTMLElement {
  static observedAttributes = ['label', 'gap', 'min-visible', 'max-visible', 'collapse-from', 'items']

  private _items: readonly OverflowListItem[] = []
  private _labels: Partial<OverflowListLabels> | undefined
  private controller: OverflowListController | undefined
  private stopI18n: (() => void) | undefined
  private root: HTMLDivElement | undefined
  private track: HTMLUListElement | undefined
  private trigger: HTMLButtonElement | undefined
  private menu: HTMLDivElement | undefined
  private menuId = `um-overflow-menu-${Math.random().toString(36).slice(2, 9)}`
  private lastMenuKey = ''
  private lastTrackKey = ''

  get items(): readonly OverflowListItem[] {
    return this._items
  }
  set items(value: readonly OverflowListItem[]) {
    this._items = Array.isArray(value) ? value : []
    if (this.isConnected) {
      this.render()
      this.controller?.sync()
    }
  }

  get labels(): Partial<OverflowListLabels> | undefined {
    return this._labels
  }
  set labels(value: Partial<OverflowListLabels> | undefined) {
    this._labels = value
    if (this.isConnected) this.render()
  }

  connectedCallback() {
    if (this._items.length === 0) {
      this.parseItemsAttr()
    }
    if (!this.root) {
      this.root = document.createElement('div')
      this.root.className = 'overflow-list'
      this.track = document.createElement('ul')
      this.track.className = 'overflow-list-track'
      this.track.setAttribute('role', 'list')

      this.trigger = document.createElement('button')
      this.trigger.type = 'button'
      this.trigger.className = 'overflow-list-trigger'
      this.trigger.setAttribute('aria-haspopup', 'menu')
      this.trigger.setAttribute('aria-controls', this.menuId)
      this.trigger.addEventListener('click', () => this.controller?.toggleMenu())
      this.trigger.addEventListener('keydown', event => this.controller?.handleTriggerKeyDown(event))

      this.menu = document.createElement('div')
      this.menu.id = this.menuId
      this.menu.className = 'overflow-list-menu'
      this.menu.setAttribute('role', 'menu')
      this.menu.hidden = true
      this.menu.addEventListener('keydown', event => this.controller?.handleMenuKeyDown(event))

      this.root.append(this.track, this.menu)
      this.append(this.root)
    }

    this.controller?.disconnect()
    this.controller = new OverflowListController({
      getOptions: () => ({
        items: this._items,
        label: this.getAttribute('label') ?? undefined,
        gap: this.getAttribute('gap') ?? undefined,
        minVisible: parseNumberAttr(this.getAttribute('min-visible')),
        maxVisible: parseNumberAttr(this.getAttribute('max-visible')),
        collapseFrom: this.getAttribute('collapse-from') === 'start' ? 'start' : 'end',
        labels: this._labels,
        onSelect: (key, item) => {
          this.dispatchEvent(new CustomEvent('um-select', {
            bubbles: true,
            composed: true,
            detail: { key, item },
          }))
        },
        onOverflowChange: detail => {
          this.dispatchEvent(new CustomEvent('um-overflow-change', {
            bubbles: true,
            composed: true,
            detail,
          }))
        },
      }),
      onUpdate: () => this.render(),
    })

    this.render()
    this.controller.connect(this.root)
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => {
      this.render()
      // Another language can change the width of the "more" button.
      this.controller?.sync()
    })
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback(name: string) {
    if (name === 'items') this.parseItemsAttr()
    if (!this.isConnected) return
    this.render()
    this.controller?.sync()
  }

  private parseItemsAttr() {
    const raw = this.getAttribute('items')
    if (!raw) return
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) this._items = parsed as OverflowListItem[]
    } catch {
      // Ignore invalid JSON attribute; keep current items.
    }
  }

  private render() {
    if (!this.root || !this.track || !this.trigger || !this.menu) return
    const copy = overflowListLabels(this._labels, this.getAttribute('label') ?? undefined, getElementI18n(this))
    const collapseFrom: OverflowCollapseFrom = this.getAttribute('collapse-from') === 'start' ? 'start' : 'end'
    const visibleCount = this.controller?.state.visibleCount ?? this._items.length
    const menuOpen = this.controller?.state.menuOpen ?? false
    const activeMenuIndex = this.controller?.state.activeMenuIndex ?? -1
    const { visible, hidden } = partitionOverflowItems(this._items, visibleCount, collapseFrom)
    const visibleKeys = new Set(visible.map(item => item.key))

    this.track.setAttribute('aria-label', copy.listLabel)
    const styles = overflowListStyle({ gap: this.getAttribute('gap') ?? undefined })
    if (styles['--overflow-list-gap'] === undefined) this.track.style.removeProperty('--overflow-list-gap')
    else this.track.style.setProperty('--overflow-list-gap', styles['--overflow-list-gap'])

    const triggerWrapper = this.track.querySelector<HTMLLIElement>('[data-overflow-trigger-entry]')
      ?? (() => {
        const li = document.createElement('li')
        li.className = 'overflow-list-entry'
        li.dataset.overflowTriggerEntry = ''
        li.append(this.trigger!)
        return li
      })()

    triggerWrapper.hidden = hidden.length === 0
    this.trigger.hidden = hidden.length === 0
    this.trigger.textContent = formatOverflowCount(hidden.length, copy.moreText)
    this.trigger.setAttribute('aria-label', formatOverflowCount(hidden.length, copy.overflowTriggerLabel))
    this.trigger.setAttribute('aria-expanded', String(menuOpen))

    const trackSignature = `${collapseFrom}:${this._items.map(i => `${i.key}|${i.label}|${i.href ?? ''}|${Boolean(i.disabled)}|${i.badge ?? ''}`).join(';')}`
    if (trackSignature !== this.lastTrackKey) {
      this.lastTrackKey = trackSignature
      const entries: HTMLElement[] = []
      for (const item of this._items) {
        const li = document.createElement('li')
        li.className = 'overflow-list-entry'
        li.dataset.overflowItem = item.key
        li.append(this.createControl(item, false, -1))
        entries.push(li)
      }
      this.track.replaceChildren()
      if (collapseFrom === 'start') {
        this.track.append(triggerWrapper, ...entries)
      } else {
        this.track.append(...entries, triggerWrapper)
      }
    }

    for (const li of this.track.querySelectorAll<HTMLLIElement>('[data-overflow-item]')) {
      li.hidden = !visibleKeys.has(li.dataset.overflowItem!)
    }

    this.menu.setAttribute('aria-label', copy.overflowMenuLabel)
    this.menu.hidden = !menuOpen || hidden.length === 0
    const menuSignature = hidden.map(i => `${i.key}|${i.label}|${i.href ?? ''}|${Boolean(i.disabled)}|${i.badge ?? ''}`).join(';')
    if (menuSignature !== this.lastMenuKey) {
      this.lastMenuKey = menuSignature
      this.menu.replaceChildren()
      hidden.forEach((item, idx) => {
        this.menu!.append(this.createControl(item, true, idx === activeMenuIndex ? 0 : -1))
      })
    } else {
      const buttons = this.menu.querySelectorAll<HTMLElement>('[role="menuitem"]')
      buttons.forEach((btn, idx) => {
        btn.tabIndex = idx === activeMenuIndex ? 0 : -1
      })
    }
  }

  private createControl(item: OverflowListItem, inMenu: boolean, menuTabIndex: number): HTMLElement {
    const isLink = Boolean(item.href && !item.disabled)
    const el = document.createElement(isLink ? 'a' : 'button')
    el.className = inMenu ? 'overflow-list-menu-item' : 'overflow-list-item'
    if (isLink) {
      (el as HTMLAnchorElement).href = item.href!
    } else {
      const btn = el as HTMLButtonElement
      btn.type = 'button'
      btn.disabled = Boolean(item.disabled)
    }
    if (inMenu) {
      el.setAttribute('role', 'menuitem')
      el.tabIndex = menuTabIndex
    }
    if (item.disabled) {
      el.setAttribute('aria-disabled', 'true')
    }

    const labelSpan = document.createElement('span')
    labelSpan.textContent = item.label
    el.append(labelSpan)
    if (item.badge) {
      const badge = document.createElement('span')
      badge.className = 'overflow-list-badge'
      badge.textContent = item.badge
      el.append(badge)
    }
    el.addEventListener('click', () => {
      // The list can hold a newer object for the same key.
      this.controller?.selectItem(this._items.find(({ key }) => key === item.key) ?? item, inMenu)
    })
    return el
  }
}
