import { syncPopover } from './catalog-picker.js'
import { inlineArrowStep, isRtl } from './direction.js'
import { isEditable } from './editable.js'
import { labelTable } from './i18n/labels.js'
import { observeInteractOutside } from './interact-outside.js'
import { observeLongPress } from './long-press.js'
import { pushOverlayLayer } from './overlay-stack.js'
import { foldSearchText } from './search-text.js'
import { SlotController } from './slot-controller.js'
import type { SlotOptions } from './slot-controller.js'
import { h, renderView, viewAttributes, viewChildren } from './view.js'
import type { ViewContent } from './view.js'

export interface ContextMenuItem {
  /** Unique in the whole menu, also among the items of submenus. */
  key: string
  label: string
  /** Emoji or symbol before the label. It is decoration. */
  icon?: string
  /** Keys that do the same, such as "Ctrl+C". The menu only shows them. */
  shortcut?: string
  /** Shows a check mark, and makes the item one that turns on and off. */
  checked?: boolean
  danger?: boolean
  disabled?: boolean
  /** Draws a line above the item. */
  separator?: boolean
  /** Items of a submenu. The item itself then does nothing else. */
  items?: readonly ContextMenuItem[]
}

export interface ContextMenuAction {
  key: string
  /** What was pressed inside the area. Find the row or card with `target.closest(…)`. */
  target: Element
}

export interface ContextMenuLabels {
  /** Accessible name of the menu. */
  menu: string
}

export interface ContextMenuOptions extends SlotOptions {
  items: readonly ContextMenuItem[]
  /** Accessible name of the menu, such as "Actions with the file". */
  label?: string
  /** Leaves the menu of the browser in place. */
  disabled?: boolean
  labels?: Partial<ContextMenuLabels>
  onAction?: (action: ContextMenuAction) => void
  onOpenChange?: (open: boolean) => void
}

const contextMenuLabels = /* @__PURE__ */ labelTable<ContextMenuLabels>(({ t }) => ({ menu: t('contextMenu.menu', 'Actions') }))

/** Time for a pointer to cross other items on its way to a submenu. */
const submenuDelay = 200
const typeAheadTime = 700
const pageMargin = 8

interface OpenMenu {
  x: number
  y: number
  target: Element
  /** Where focus was. */
  origin: Element | null
  /** Keys of the items whose submenus are open, from the outside in. */
  chain: readonly string[]
  end: AbortController
}

/** A menu that opens at the pointer with a right click, a long press of a finger, or Shift+F10. */
export class ContextMenuController extends SlotController<ContextMenuOptions> {
  private open: OpenMenu | undefined
  private hoverTimer: ReturnType<typeof setTimeout> | undefined
  private typed = { text: '', time: 0 }

  private get popup() { return this.part('context-menu-popup') }

  protected rootAttributes() { return { 'data-open': this.open !== undefined } }

  protected updated() {
    const { popup, options } = this
    if (!popup) return
    if (this.open && (options.disabled || !options.items?.length)) return this.close(true)
    const { open } = this
    const label = options.label ?? contextMenuLabels(options.labels, options.i18n).menu
    renderView(popup, {
      attributes: viewAttributes({ ...this.menuAttributes('menu', label, open !== undefined), style: { '--context-menu-x': `${open?.x ?? 0}px`, '--context-menu-y': `${open?.y ?? 0}px` } }),
      children: viewChildren(open && this.rows(options.items, open.chain)),
    })
    syncPopover(popup, open !== undefined)
    for (const menu of popup.querySelectorAll<HTMLElement>('.context-menu-popup')) syncPopover(menu, true)
  }

  private menuAttributes(id: string, label: string, isOpen: boolean) {
    return { id: `${this.idPrefix}-${id}`, role: 'menu', 'aria-label': label, tabindex: -1, popover: 'manual', hidden: !isOpen }
  }

  private rows(items: readonly ContextMenuItem[], chain: readonly string[]): ViewContent {
    return items.map((item, index) => {
      const { key, checked, icon } = item
      const isOpen = item.items !== undefined && chain[0] === key
      const id = `sub-${this.open!.chain.length - chain.length}`
      const anchor = `--${this.idPrefix}-${id}`
      return [
        item.separator && index > 0 && h('div', { key: `line-${key}`, class: 'dropdown-divider', role: 'separator' }),
        h('div', { key: `item-${key}`, class: 'context-menu-entry', role: 'none' },
          h('button', {
            type: 'button',
            class: 'dropdown-item context-menu-item',
            role: checked === undefined ? 'menuitem' : 'menuitemcheckbox',
            tabindex: -1,
            'data-key': key,
            'data-danger': item.danger,
            'data-disabled': item.disabled,
            'aria-disabled': item.disabled || undefined,
            'aria-checked': checked,
            'aria-haspopup': item.items && 'menu',
            'aria-expanded': item.items && isOpen,
            'aria-controls': isOpen ? `${this.idPrefix}-${id}` : undefined,
            style: isOpen ? { 'anchor-name': anchor } : undefined,
          },
          checked !== undefined && h('span', { class: 'context-menu-check', 'aria-hidden': 'true' }),
          icon && h('span', { class: 'context-menu-icon', 'aria-hidden': 'true' }, icon),
          h('span', { class: 'context-menu-label' }, item.label),
          item.shortcut && h('kbd', { class: 'context-menu-shortcut' }, item.shortcut),
          item.items && h('span', { class: 'context-menu-arrow', 'aria-hidden': 'true' })),
          isOpen && h('div', { class: 'dropdown context-menu-popup context-menu-sub', ...this.menuAttributes(id, item.label, true), style: { 'position-anchor': anchor } },
            this.rows(item.items!, chain.slice(1)))),
      ]
    })
  }

  protected listen(root: HTMLElement, signal: AbortSignal) {
    const isInside = (event: Event) => event.target instanceof Node && Boolean(this.popup?.contains(event.target))
    // Safari on a phone has no `contextmenu` event. The helper also stops the one that other browsers send.
    const stopPress = observeLongPress(root, () => ({
      touchOnly: true,
      keyboard: false,
      disabled: this.open !== undefined || this.isOff,
      onLongPress: ({ event }) => {
        if ('clientX' in event && event.target instanceof Element) this.show(event.target, event.clientX, event.clientY)
      },
    }))
    signal.addEventListener('abort', () => {
      stopPress()
      this.finish()
      this.render()
    }, { once: true })

    root.addEventListener('contextmenu', event => {
      if (event.defaultPrevented) return
      if (isInside(event)) return event.preventDefault()
      // Text fields need the menu of the browser for spelling and paste. With Shift it is always there.
      if (this.isOff || isEditable(event) || event.shiftKey || !(event.target instanceof Element)) return
      event.preventDefault()
      this.show(event.target, event.clientX, event.clientY)
    }, { signal })
    root.addEventListener('keydown', event => {
      if (event.defaultPrevented) return
      if (isInside(event)) return this.keydown(event)
      if (event.key !== 'ContextMenu' && !(event.key === 'F10' && event.shiftKey)) return
      if (this.isOff || isEditable(event) || !(event.target instanceof Element)) return
      event.preventDefault()
      const rect = event.target.getBoundingClientRect()
      this.show(event.target, isRtl(event.target) ? rect.right : rect.left, rect.bottom, true)
    }, { signal })
    root.addEventListener('click', event => {
      if (!isInside(event)) return
      // The area may have its own click, such as opening a card.
      event.stopPropagation()
      const item = this.itemOf(event.target)
      if (item) this.choose(item)
    }, { signal })
    root.addEventListener('pointermove', event => {
      if (event.pointerType === 'mouse' && isInside(event)) this.hover(event.target)
    }, { signal })
  }

  private get isOff(): boolean { return Boolean(this.options.disabled) || !this.options.items?.length }

  private show(target: Element, x: number, y: number, isKeyboard = false) {
    const origin = this.open?.origin ?? document.activeElement
    const wasOpen = this.open !== undefined
    this.finish()
    const end = new AbortController()
    const { signal } = end
    this.open = { x, y, target, origin, chain: [], end }
    this.render()
    const { popup } = this
    if (!popup) return
    this.place(popup)
    // A new observer each time: the press that opens the menu ends outside of it.
    const stopOutside = observeInteractOutside(() => [popup], () => this.close())
    const leaveStack = pushOverlayLayer({ element: popup, close: () => this.close(true) })
    signal.addEventListener('abort', () => { stopOutside(); leaveStack() }, { once: true })
    const view = popup.ownerDocument.defaultView
    view?.addEventListener('blur', () => this.close(), { signal })
    view?.addEventListener('resize', () => this.close(), { signal })
    // The menu stays where it is, so the page must not move away under it.
    popup.ownerDocument.addEventListener('scroll', event => {
      if (!(event.target instanceof Node && popup.contains(event.target))) this.close()
    }, { capture: true, signal })
    if (isKeyboard) this.focusAt(popup, 0)
    else popup.focus({ preventScroll: true })
    if (!wasOpen) this.options.onOpenChange?.(true)
  }

  /** Keeps the whole menu inside the window. */
  private place(popup: HTMLElement) {
    const open = this.open!
    const { width, height } = popup.getBoundingClientRect()
    const { clientWidth, clientHeight } = popup.ownerDocument.documentElement
    const x = isRtl(popup) ? open.x - width : open.x
    const y = open.y + height + pageMargin > clientHeight ? open.y - height : open.y
    open.x = Math.max(pageMargin, Math.min(x, clientWidth - width - pageMargin))
    open.y = Math.max(pageMargin, Math.min(y, clientHeight - height - pageMargin))
    this.render()
  }

  private finish() {
    clearTimeout(this.hoverTimer)
    this.open?.end.abort()
    this.open = undefined
    this.typed.text = ''
  }

  private close(restoreFocus = false) {
    const { open, popup } = this
    if (!open) return
    // First, because focus would be lost together with the menu.
    if (restoreFocus || popup?.contains(document.activeElement)) {
      const { origin } = open
      if (origin instanceof HTMLElement && origin.isConnected && origin !== document.body) origin.focus({ preventScroll: true })
    }
    this.finish()
    this.render()
    this.options.onOpenChange?.(false)
  }

  private itemOf(node: EventTarget | null): HTMLElement | null {
    return node instanceof Element ? node.closest<HTMLElement>('.context-menu-item') : null
  }
  /** Items of the menu around this element, or of the whole popup. */
  private itemsOf(menu: Element): HTMLElement[] {
    return [...menu.querySelectorAll<HTMLElement>('.context-menu-item:not([aria-disabled="true"])')]
      .filter(item => item.closest('.context-menu-popup') === menu)
  }
  private focusAt(menu: Element, index: number) {
    const items = this.itemsOf(menu)
    items[(index + items.length) % items.length]?.focus({ preventScroll: true })
  }

  private dataOf(key: string | undefined, items = this.options.items): ContextMenuItem | undefined {
    for (const item of items) {
      const found = item.key === key ? item : item.items && this.dataOf(key, item.items)
      if (found) return found
    }
    return undefined
  }
  /** Keys of the submenus around an element. */
  private chainOf(element: Element): string[] {
    const chain: string[] = []
    for (let menu = element.closest('.context-menu-sub'); menu; menu = menu.parentElement!.closest('.context-menu-sub')) {
      chain.unshift(this.itemOf(menu.previousElementSibling)!.dataset.key!)
    }
    return chain
  }
  private setChain(chain: readonly string[]) {
    clearTimeout(this.hoverTimer)
    const { open } = this
    if (!open || chain.join('\n') === open.chain.join('\n')) return
    open.chain = chain
    this.render()
  }

  private hover(node: EventTarget | null) {
    const item = this.itemOf(node)
    if (!item || item === document.activeElement || item.getAttribute('aria-disabled') === 'true') return
    item.focus({ preventScroll: true })
    clearTimeout(this.hoverTimer)
    const chain = this.chainOf(item)
    if (this.dataOf(item.dataset.key)?.items) chain.push(item.dataset.key!)
    this.hoverTimer = setTimeout(() => this.setChain(chain), submenuDelay)
  }

  private choose(element: HTMLElement, isKeyboard = false) {
    const item = this.dataOf(element.dataset.key)
    const { open } = this
    if (!open || !item || item.disabled) return
    if (item.items) return this.enter(element, isKeyboard)
    // Closed first: the action may open a dialog, which takes the focus.
    this.close(true)
    this.options.onAction?.({ key: item.key, target: open.target })
  }

  private enter(element: HTMLElement, isKeyboard: boolean) {
    this.setChain([...this.chainOf(element), element.dataset.key!])
    const menu = element.nextElementSibling
    if (isKeyboard && menu) this.focusAt(menu, 0)
  }

  private keydown(event: KeyboardEvent) {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || !(event.target instanceof Element)) return
    const menu = event.target.closest('.context-menu-popup')!
    const item = this.itemOf(event.target)
    const items = this.itemsOf(menu)
    const index = item ? items.indexOf(item) : -1
    const parent = menu.classList.contains('context-menu-sub') ? menu.previousElementSibling as HTMLElement : undefined
    const step = inlineArrowStep(event.key, menu)
    if (event.key === 'Tab') return this.close(true)
    if (event.key === 'ArrowDown') this.focusAt(menu, index + 1)
    else if (event.key === 'ArrowUp') this.focusAt(menu, index < 0 ? -1 : index - 1)
    else if (event.key === 'Home') this.focusAt(menu, 0)
    else if (event.key === 'End') this.focusAt(menu, -1)
    else if (event.key === 'Enter' || event.key === ' ') {
      if (item && !event.repeat) this.choose(item, true)
    } else if (step === 1) {
      if (item && item.getAttribute('aria-haspopup')) this.choose(item, true)
    } else if (step === -1 || event.key === 'Escape') {
      if (parent) {
        parent.focus({ preventScroll: true })
        this.setChain(this.chainOf(parent))
      } else if (event.key === 'Escape') this.close(true)
    } else if (event.key.length === 1) this.typeAhead(event, items, index)
    else return
    event.preventDefault()
    // A dialog or a list around the area must not react as well.
    event.stopPropagation()
  }

  /** Goes to the next item that starts with the typed letters. */
  private typeAhead({ key, timeStamp }: KeyboardEvent, items: readonly HTMLElement[], index: number) {
    const locale = this.options.i18n?.locale ?? 'en'
    this.typed = { text: timeStamp - this.typed.time < typeAheadTime ? this.typed.text + key : key, time: timeStamp }
    const text = foldSearchText(this.typed.text, locale)
    // The same letter again means the next item with it.
    const isRepeated = [...text].every(letter => letter === text[0])
    const start = index + (isRepeated ? 1 : 0)
    const wanted = isRepeated ? text[0]! : text
    const from = Math.max(0, start)
    const found = [...items.slice(from), ...items.slice(0, from)]
      .find(item => foldSearchText(this.dataOf(item.dataset.key)?.label ?? '', locale).startsWith(wanted))
    found?.focus({ preventScroll: true })
  }
}
