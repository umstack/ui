import {
  buildTabBarView,
  nextTabAfterClose,
  reorderTabBarItems,
  resolveTabBarValue,
  TabBarController,
  type TabBarItem,
  type TabBarItemView,
  type TabBarLabels,
  type TabBarOptions,
  type TabBarOverflowMode,
  type TabBarRenderView,
  type TabBarReorderEvent,
} from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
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

const closePath = 'M18 6L6 18M6 6l12 12'

function createIcon(pathD: string, className?: string): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  if (className) svg.setAttribute('class', className)
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', pathD)
  svg.appendChild(path)
  return svg
}

function createElement(tag: string, className: string): HTMLElement {
  const element = document.createElement(tag)
  element.className = className
  if (element instanceof HTMLButtonElement) element.type = 'button'
  return element
}

function createIconButton(className: string, icon: SVGSVGElement, step?: number): HTMLElement {
  const button = createElement('button', className)
  if (step !== undefined) button.dataset.step = String(step)
  button.append(icon)
  return button
}

/** Sets or removes one attribute. An unchanged value is left alone. */
function setAttr(element: Element, name: string, value: string | number | undefined) {
  if (value === undefined) element.removeAttribute(name)
  else if (element.getAttribute(name) !== String(value)) element.setAttribute(name, String(value))
}

/** Puts `nodes` into `parent` in order without touching those already in place, so focus stays where it is. */
function place(parent: HTMLElement, nodes: readonly Element[]) {
  for (const child of [...parent.children]) if (!nodes.includes(child)) child.remove()
  nodes.forEach((node, index) => {
    if (parent.children[index] !== node) parent.insertBefore(node, parent.children[index] ?? null)
  })
}

function setContent(control: HTMLElement, item: TabBarItem) {
  const text = control.firstChild instanceof Text ? control.firstChild : document.createTextNode('')
  if (text.data !== item.label) text.data = item.label
  if (!text.parentNode) control.prepend(text)
  let badge = control.querySelector('.tab-bar-badge')
  if (item.badge === undefined || item.badge === '') {
    badge?.remove()
    return
  }
  if (!badge) {
    badge = createElement('span', 'tab-bar-badge')
    control.append(badge)
  }
  if (badge.textContent !== String(item.badge)) badge.textContent = String(item.badge)
}

export class UmTabBar extends HTMLElement {
  static observedAttributes = [
    'items', 'label', 'value', 'default-value', 'overflow', 'max-visible',
    'closable', 'addable', 'reorderable',
  ]

  private _items: readonly TabBarItem[] = []
  private _labels: Partial<TabBarLabels> | undefined
  private _internalValue: string | undefined
  private _visibleCount: number | undefined
  private _menuOpen = false
  private _initialized = false
  private _root: HTMLElement | undefined
  private _controller: TabBarController | undefined
  private _stopI18n: (() => void) | undefined

  get items(): readonly TabBarItem[] {
    return this._items
  }

  set items(value: readonly TabBarItem[]) {
    this._items = Array.isArray(value) ? value : []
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
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    const controller = this._controller
    this._controller = undefined
    controller?.disconnect()
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (name === 'items') this._items = parseItems(newValue)
    if (name === 'value' && newValue === null && oldValue !== null) this._internalValue = oldValue
    if (this.isConnected) this._render()
  }

  private _options(): TabBarOptions {
    const i18n = getElementI18n(this)
    const rawMax = this.getAttribute('max-visible')
    const maxVisible = rawMax !== null && rawMax !== '' && Number.isFinite(Number(rawMax)) ? Number(rawMax) : undefined
    const overflow = (this.getAttribute('overflow') as TabBarOverflowMode | null) ?? 'more'
    return {
      items: this._items,
      label: this.getAttribute('label') ?? i18n.t('tabBar.label', 'Tabs'),
      value: this.getAttribute('value') ?? undefined,
      defaultValue: this.getAttribute('default-value') ?? undefined,
      overflow,
      maxVisible,
      closable: this.hasAttribute('closable'),
      addable: this.hasAttribute('addable'),
      reorderable: this.hasAttribute('reorderable'),
      labels: this._labels,
      i18n,
    }
  }

  private _emit(name: string, detail?: unknown) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true }))
  }

  private _createController(root: HTMLElement): TabBarController {
    return new TabBarController({
      root,
      getOptions: () => this._options(),
      getValue: () => this._internalValue,
      setValue: value => { this._internalValue = value; this._render() },
      onVisibleCountChange: count => { this._visibleCount = count; this._render() },
      onMenuOpenChange: open => { this._menuOpen = open; this._render() },
      onSelect: (item, event) => this._emit('um-select', { value: item.value, item, originalEvent: event }),
      onClose: item => this._emit('um-close', { value: item.value, item }),
      onAdd: () => this._emit('um-add'),
      onReorder: (event: TabBarReorderEvent) => this._emit('um-reorder', event),
    })
  }

  private _render() {
    const options = this._options()
    const view = buildTabBarView(options, resolveTabBarValue(options.items, options.value, this._internalValue), this._visibleCount)
    const tag = view.isLinkNav ? 'nav' : 'div'
    if (this._root?.localName !== tag) {
      const controller = this._controller
      this._controller = undefined
      controller?.disconnect()
      this._root = createElement(tag, 'tab-bar')
      this._root.append(createElement('div', 'tab-bar-list'))
      this.replaceChildren(this._root)
    }

    const root = this._root!
    root.dataset.overflow = options.overflow
    setAttr(root, 'aria-label', view.isLinkNav ? options.label : undefined)
    const list = this._part('tab-bar-list', () => createElement('div', 'tab-bar-list'))
    setAttr(list, 'role', view.isLinkNav ? undefined : 'tablist')
    setAttr(list, 'aria-label', view.isLinkNav ? undefined : options.label)
    place(list, view.entries.map(entry => this._renderEntry(list, entry, view, Boolean(options.reorderable))))

    const parts = [list]
    if (options.overflow === 'more') parts.push(this._renderMore(view))
    if (view.current && (options.reorderable || view.closeCurrent)) {
      parts.push(this._renderActions(view, view.current, Boolean(options.reorderable)))
    }
    if (options.addable) {
      const add = this._part('tab-bar-add', () => createIconButton('tab-bar-add', createIcon('M12 5v14M5 12h14')))
      setAttr(add, 'aria-label', view.labels.add)
      parts.push(add)
    }
    place(root, parts)

    if (this._controller) this._controller.sync()
    else if (this.isConnected) {
      this._controller = this._createController(root)
      this._controller.connect()
    }
  }

  /** A direct child of the bar, kept from the last render when it is there. */
  private _part(className: string, create: () => HTMLElement): HTMLElement {
    return [...this._root!.children].find((child): child is HTMLElement => child.classList.contains(className)) ?? create()
  }

  /** The element that already shows this tab in `parent`, or a new one. A tab may turn from a button into a link. */
  private _keyed(parent: HTMLElement, className: string, entry: TabBarItemView, controlClass: string, role: string) {
    const tag = entry.item.href !== undefined ? 'a' : 'button'
    const old = [...parent.children].find((child): child is HTMLElement =>
      child instanceof HTMLElement && child.dataset.value === entry.item.value && child.firstElementChild?.localName === tag)
    if (old) return { wrap: old, control: old.firstElementChild as HTMLElement }

    const wrap = createElement('div', className)
    wrap.dataset.value = entry.item.value
    const control = createElement(tag, controlClass)
    control.dataset.value = entry.item.value
    if (role) control.setAttribute('role', role)
    wrap.append(control)
    return { wrap, control }
  }

  private _renderControl(control: HTMLElement, entry: TabBarItemView) {
    setAttr(control, 'data-disabled', entry.disabled ? 'true' : undefined)
    setAttr(control, 'aria-disabled', entry.disabled ? 'true' : undefined)
    if (control instanceof HTMLButtonElement) control.disabled = entry.disabled
    else setAttr(control, 'href', entry.href)
    setContent(control, entry.item)
  }

  /** The cross of one tab. `exposed` is false where the role of the parent allows no other controls. */
  private _renderClose(wrap: HTMLElement, entry: TabBarItemView, view: TabBarRenderView, exposed: boolean) {
    let close = wrap.querySelector<HTMLElement>('.tab-bar-close')
    if (!entry.closable) {
      close?.remove()
      return
    }
    if (!close) {
      close = createIconButton('tab-bar-close', createIcon(closePath))
      if (!exposed) {
        close.setAttribute('aria-hidden', 'true')
        close.tabIndex = -1
      }
      wrap.append(close)
    }
    setAttr(close, 'aria-label', view.labels.close(entry.item.label))
  }

  private _renderEntry(list: HTMLElement, entry: TabBarItemView, view: TabBarRenderView, reorderable: boolean): HTMLElement {
    const isLink = entry.item.href !== undefined
    const { wrap, control } = this._keyed(list, 'tab-bar-entry', entry, 'tab-bar-tab', isLink ? '' : 'tab')
    wrap.hidden = entry.hidden
    setAttr(wrap, 'data-active', entry.active ? 'true' : undefined)
    setAttr(wrap, 'draggable', reorderable && !entry.disabled ? 'true' : undefined)
    setAttr(control, 'data-active', entry.active ? 'true' : undefined)
    if (isLink) {
      setAttr(control, 'aria-current', entry.active ? 'page' : undefined)
      setAttr(control, 'tabindex', entry.disabled ? -1 : undefined)
    } else {
      setAttr(control, 'aria-selected', String(entry.active))
      setAttr(control, 'aria-controls', entry.item.panelId)
      setAttr(control, 'tabindex', entry.tabStop ? 0 : -1)
    }
    this._renderControl(control, entry)
    this._renderClose(wrap, entry, view, view.isLinkNav)
    return wrap
  }

  private _renderMore(view: TabBarRenderView): HTMLElement {
    const more = this._part('tab-bar-more', () => {
      const wrap = createElement('div', 'tab-bar-more')
      const trigger = createElement('button', 'tab-bar-more-trigger')
      trigger.setAttribute('aria-haspopup', 'menu')
      const menu = createElement('div', 'tab-bar-more-menu')
      menu.setAttribute('role', 'menu')
      wrap.append(trigger, menu)
      return wrap
    })
    const [trigger, menu] = [...more.children] as [HTMLElement, HTMLElement]
    const count = view.labels.moreCount(view.overflow.length)
    if (trigger.textContent !== count) trigger.textContent = count
    setAttr(trigger, 'aria-expanded', String(this._menuOpen))
    setAttr(menu, 'aria-label', view.labels.moreMenu)
    place(menu, view.overflow.map(entry => {
      const { wrap, control } = this._keyed(menu, 'tab-bar-more-row', entry, 'tab-bar-more-item', 'menuitem')
      wrap.setAttribute('role', 'none')
      control.tabIndex = -1
      this._renderControl(control, entry)
      this._renderClose(wrap, entry, view, false)
      return wrap
    }))
    more.hidden = view.overflow.length === 0
    menu.hidden = !this._menuOpen
    return more
  }

  /** Buttons for the current tab: two that move it, and one that closes it from the keyboard or a screen reader. */
  private _renderActions(view: TabBarRenderView, current: TabBarItemView, reorderable: boolean): HTMLElement {
    const actions = this._part('tab-bar-actions', () => createElement('div', 'tab-bar-actions'))
    actions.dataset.value = current.item.value
    const button = (selector: string, create: () => HTMLElement, label: string) => {
      const element = actions.querySelector<HTMLElement>(selector) ?? create()
      setAttr(element, 'aria-label', label)
      return element
    }
    const buttons: HTMLElement[] = []
    if (reorderable) {
      const previous = button('[data-step="-1"]', () => createIconButton('tab-bar-move-btn', createIcon('M15 6l-6 6 6 6', 'um-mirror-rtl'), -1), view.labels.movePrevious(current.item.label))
      const next = button('[data-step="1"]', () => createIconButton('tab-bar-move-btn', createIcon('M9 6l6 6-6 6', 'um-mirror-rtl'), 1), view.labels.moveNext(current.item.label))
      setAttr(previous, 'aria-disabled', current.canMovePrev ? undefined : 'true')
      setAttr(next, 'aria-disabled', current.canMoveNext ? undefined : 'true')
      buttons.push(previous, next)
    }
    if (view.closeCurrent) {
      buttons.push(button('.tab-bar-close', () => createIconButton('tab-bar-close tab-bar-close-current', createIcon(closePath)), view.labels.close(current.item.label)))
    }
    place(actions, buttons)
    return actions
  }
}
