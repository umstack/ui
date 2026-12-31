import { syncPopover } from './catalog-picker.js'
import { inlineArrowStep } from './direction.js'
import { foldSearchText } from './search-text.js'
import { h } from './view.js'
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

/** Time for a pointer to cross other items on its way to a submenu. */
const submenuDelay = 200
const typeAheadTime = 700

export interface MenuTreeHost {
  idPrefix: () => string | undefined
  /** Items of the first menu. */
  items: () => readonly ContextMenuItem[]
  locale: () => string | undefined
  render: () => void
  /** Closes everything and returns the focus. */
  close: () => void
  action: (key: string) => void
  /** Left from the first menu (-1), or right from an item without a submenu (1), in reading order. */
  leave?: (step: 1 | -1) => void
}

/** An open menu with its submenus: the rows, the keyboard, the letters, and the pointer. ContextMenu and Menubar share it. */
export class MenuTree {
  /** Keys of the items whose submenus are open, from the outside in. */
  private chain: readonly string[] = []
  private hoverTimer: ReturnType<typeof setTimeout> | undefined
  private typed = { text: '', time: 0 }

  constructor(private readonly host: MenuTreeHost) {}

  /** Closes the submenus without drawing. */
  reset() {
    clearTimeout(this.hoverTimer)
    this.chain = []
    this.typed.text = ''
  }

  /** Call after each drawing. */
  showSubmenus(menu: Element) {
    for (const submenu of menu.querySelectorAll<HTMLElement>('.context-menu-sub')) syncPopover(submenu, true)
  }

  /** Attributes of one menu. */
  menuAttributes(id: string, label: string, isOpen = true) {
    return { id: `${this.host.idPrefix()}-${id}`, role: 'menu', 'aria-label': label, tabindex: -1, popover: 'manual', hidden: !isOpen }
  }

  /** The content of the first menu, with the open submenus inside. */
  rows(items = this.host.items(), chain = this.chain): ViewContent {
    return items.map((item, index) => {
      const { key, checked, icon } = item
      const isOpen = item.items !== undefined && chain[0] === key
      const id = `sub-${this.chain.length - chain.length}`
      const anchor = `--${this.host.idPrefix()}-${id}`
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
            'aria-controls': isOpen ? `${this.host.idPrefix()}-${id}` : undefined,
            style: isOpen ? { 'anchor-name': anchor } : undefined,
          },
          checked !== undefined && h('span', { class: 'context-menu-check', 'aria-hidden': 'true' }),
          icon && h('span', { class: 'context-menu-icon', 'aria-hidden': 'true' }, icon),
          h('span', { class: 'context-menu-label' }, item.label),
          item.shortcut && h('kbd', { class: 'context-menu-shortcut' }, item.shortcut),
          item.items && h('span', { class: 'context-menu-arrow', 'aria-hidden': 'true' })),
          isOpen && h('div', { class: 'dropdown context-menu-popup context-menu-sub', ...this.menuAttributes(id, item.label), style: { 'position-anchor': anchor } },
            this.rows(item.items!, chain.slice(1)))),
      ]
    })
  }

  private itemOf(node: EventTarget | null): HTMLElement | null {
    return node instanceof Element ? node.closest<HTMLElement>('.context-menu-item') : null
  }
  /** Items of the menu around this element, or of the whole popup. */
  private itemsOf(menu: Element): HTMLElement[] {
    return [...menu.querySelectorAll<HTMLElement>('.context-menu-item:not([aria-disabled="true"])')]
      .filter(item => item.closest('.context-menu-popup') === menu)
  }
  /** Moves the focus to an item. -1 is the last one. */
  focusAt(menu: Element, index: number) {
    const items = this.itemsOf(menu)
    items[(index + items.length) % items.length]?.focus({ preventScroll: true })
  }

  private dataOf(key: string | undefined, items = this.host.items()): ContextMenuItem | undefined {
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
    if (chain.join('\n') === this.chain.join('\n')) return
    this.chain = chain
    this.host.render()
  }

  /** A mouse moved over the menus. */
  hover(node: EventTarget | null) {
    const item = this.itemOf(node)
    if (!item || item === document.activeElement || item.getAttribute('aria-disabled') === 'true') return
    item.focus({ preventScroll: true })
    clearTimeout(this.hoverTimer)
    const chain = this.chainOf(item)
    if (this.dataOf(item.dataset.key)?.items) chain.push(item.dataset.key!)
    this.hoverTimer = setTimeout(() => this.setChain(chain), submenuDelay)
  }

  /** A click somewhere in the menus. */
  press(node: EventTarget | null) {
    const item = this.itemOf(node)
    if (item) this.choose(item)
  }

  private choose(element: HTMLElement, isKeyboard = false) {
    const item = this.dataOf(element.dataset.key)
    if (!item || item.disabled) return
    if (item.items) this.enter(element, isKeyboard)
    else this.host.action(item.key)
  }

  private enter(element: HTMLElement, isKeyboard: boolean) {
    this.setChain([...this.chainOf(element), element.dataset.key!])
    const menu = element.nextElementSibling
    if (isKeyboard && menu) this.focusAt(menu, 0)
  }

  /** A key press somewhere in the menus. */
  keydown(event: KeyboardEvent) {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || !(event.target instanceof Element)) return
    const menu = event.target.closest('.context-menu-popup')!
    const item = this.itemOf(event.target)
    const items = this.itemsOf(menu)
    const index = item ? items.indexOf(item) : -1
    const parent = menu.classList.contains('context-menu-sub') ? menu.previousElementSibling as HTMLElement : undefined
    const step = inlineArrowStep(event.key, menu)
    if (event.key === 'Tab') return this.host.close()
    if (event.key === 'ArrowDown') this.focusAt(menu, index + 1)
    else if (event.key === 'ArrowUp') this.focusAt(menu, index < 0 ? -1 : index - 1)
    else if (event.key === 'Home') this.focusAt(menu, 0)
    else if (event.key === 'End') this.focusAt(menu, -1)
    else if (event.key === 'Enter' || event.key === ' ') {
      if (item && !event.repeat) this.choose(item, true)
    } else if (step === 1) {
      if (item?.getAttribute('aria-haspopup')) this.choose(item, true)
      else this.host.leave?.(1)
    } else if (step === -1 || event.key === 'Escape') {
      if (parent) {
        parent.focus({ preventScroll: true })
        this.setChain(this.chainOf(parent))
      } else if (event.key === 'Escape') this.host.close()
      else this.host.leave?.(-1)
    } else if (event.key.length === 1) {
      this.typeAhead(event, items, index, element => this.dataOf(element.dataset.key)?.label)?.focus({ preventScroll: true })
    } else return
    event.preventDefault()
    // A dialog or a list around the area must not react as well.
    event.stopPropagation()
  }

  /** The next item that starts with the typed letters. */
  typeAhead({ key, timeStamp }: KeyboardEvent, items: readonly HTMLElement[], index: number, labelOf: (item: HTMLElement) => string | undefined): HTMLElement | undefined {
    const locale = this.host.locale() ?? 'en'
    this.typed = { text: timeStamp - this.typed.time < typeAheadTime ? this.typed.text + key : key, time: timeStamp }
    const text = foldSearchText(this.typed.text, locale)
    // The same letter again means the next item with it.
    const isRepeated = [...text].every(letter => letter === text[0])
    const start = index + (isRepeated ? 1 : 0)
    const wanted = isRepeated ? text[0]! : text
    const from = Math.max(0, start)
    return [...items.slice(from), ...items.slice(0, from)]
      .find(item => foldSearchText(labelOf(item) ?? '', locale).startsWith(wanted))
  }
}
