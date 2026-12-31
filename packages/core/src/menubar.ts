import { syncPopover } from './catalog-picker.js'
import { ContentController, isPlainKey } from './content-controller.js'
import { inlineArrowStep } from './direction.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { observeInteractOutside } from './interact-outside.js'
import { MenuTree } from './menu-tree.js'
import type { ContextMenuItem } from './menu-tree.js'
import { pushOverlayLayer } from './overlay-stack.js'
import { h } from './view.js'
import type { ViewContent } from './view.js'

export interface MenubarItem {
  /** Unique among the menus of the bar. */
  key: string
  label: string
  disabled?: boolean
  /** Items of the menu. Their keys are unique in the whole bar. Without items the menu cannot open. */
  items: readonly ContextMenuItem[]
}

export interface MenubarLabels {
  /** Accessible name when there is no `label`. */
  bar: string
}

export interface MenubarOptions {
  items: readonly MenubarItem[]
  /** Accessible name of the bar, such as "Document". */
  label?: string
  labels?: Partial<MenubarLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
  /** Gets the key of the chosen item. */
  onAction?: (key: string) => void
  /** Called when a menu opens and when the last one closes, not on the way from one menu to the next. */
  onOpenChange?: (open: boolean) => void
}

const menubarLabels = /* @__PURE__ */ labelTable<MenubarLabels>(({ t }) => ({ bar: t('menubar.bar', 'Menu') }))

const canOpen = (item: MenubarItem) => !item.disabled && item.items.length > 0

/** A row of menus, like the one at the top of a desktop program. */
export class MenubarController extends ContentController<MenubarOptions> {
  private open: { key: string; end: AbortController } | undefined
  /** The menu that Tab goes to. */
  private current: string | undefined
  private readonly tree = new MenuTree({
    idPrefix: () => this.idPrefix,
    items: () => this.items.find(item => item.key === this.open?.key)?.items ?? [],
    locale: () => this.options.i18n?.locale,
    render: () => this.render(),
    close: () => this.close(true),
    action: key => {
      // Closed first: the action may open a dialog, which takes the focus.
      this.close(true)
      this.options.onAction?.(key)
    },
    leave: step => {
      const { buttons } = this
      const index = buttons.findIndex(button => button.dataset.key === this.open?.key)
      this.show(buttons[(index + step + buttons.length) % buttons.length]!, 0)
    },
  })

  private get items() { return this.options.items ?? [] }
  private get popup() { return this.find<HTMLElement>('menubar-popup') }
  /** Buttons of the menus that can open. */
  private get buttons() { return [...this.root!.querySelectorAll<HTMLElement>('.menubar-item:not([aria-disabled="true"])')] }
  private buttonOf(node: EventTarget | null) {
    return node instanceof Element ? node.closest<HTMLElement>('.menubar-item:not([aria-disabled="true"])') : null
  }

  override sync(): void {
    const { open } = this
    if (open && !this.items.some(item => item.key === open.key && canOpen(item))) this.close()
    else super.sync()
  }

  protected override rootAttributes() {
    const { label, labels, i18n } = this.options
    return { role: 'menubar', 'aria-label': label ?? menubarLabels(labels, i18n).bar }
  }

  protected content(): ViewContent {
    const { items, open, current, tree } = this
    const stop = (items.find(item => item.key === current && canOpen(item)) ?? items.find(canOpen))?.key
    return items.map(item => {
      const isOpen = open?.key === item.key
      const id = `${this.idPrefix}-menu`
      const anchor = `--${id}`
      return h('div', { key: item.key, class: 'menubar-entry', role: 'none' },
        h('button', {
          type: 'button',
          class: 'menubar-item',
          role: 'menuitem',
          tabindex: item.key === stop ? 0 : -1,
          'data-key': item.key,
          'aria-disabled': canOpen(item) ? undefined : true,
          'aria-haspopup': 'menu',
          'aria-expanded': isOpen,
          'aria-controls': isOpen ? id : undefined,
          style: isOpen ? { 'anchor-name': anchor } : undefined,
        }, item.label),
        isOpen && h('div', { class: 'dropdown context-menu-popup menubar-popup', ...tree.menuAttributes('menu', item.label), style: { 'position-anchor': anchor } },
          tree.rows()))
    })
  }

  protected override updated() {
    const { popup } = this
    if (!popup) return
    syncPopover(popup, true)
    this.tree.showSubmenus(popup)
  }

  protected override fallbackFocus() {
    const { buttons } = this
    return buttons.find(button => button.tabIndex === 0)
  }

  protected listen(root: HTMLElement, signal: AbortSignal) {
    const isInMenu = (event: Event) => event.target instanceof Node && Boolean(this.popup?.contains(event.target))
    root.addEventListener('click', event => {
      if (isInMenu(event)) return this.tree.press(event.target)
      const button = this.buttonOf(event.target)
      if (!button) return
      if (this.open?.key === button.dataset.key) this.close(true)
      // A screen reader clicks without a pointer, and goes on inside the menu.
      else this.show(button, event.detail === 0 ? 0 : undefined)
    }, { signal })
    root.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !this.open) return
      if (isInMenu(event)) return this.tree.hover(event.target)
      const button = this.buttonOf(event.target)
      if (button && button.dataset.key !== this.open.key) this.show(button)
    }, { signal })
    root.addEventListener('focusin', event => {
      const key = this.buttonOf(event.target)?.dataset.key
      if (key === undefined || key === this.current) return
      this.current = key
      this.render()
    }, { signal })
    root.addEventListener('keydown', event => {
      if (event.defaultPrevented) return
      if (isInMenu(event)) this.tree.keydown(event)
      else this.barKeydown(event)
    }, { signal })
    signal.addEventListener('abort', () => {
      this.finish()
      this.render()
    }, { once: true })
  }

  /** Opens the menu of a button. `index` is the item that gets the focus; without it the focus stays on the bar. */
  private show(button: HTMLElement, index?: number) {
    const wasOpen = this.open !== undefined
    const end = this.open?.end ?? new AbortController()
    this.tree.reset()
    // Before the old menu goes away, because focus would be lost together with it.
    button.focus({ preventScroll: true })
    this.open = { key: button.dataset.key!, end }
    this.render()
    const { popup, root } = this
    if (index !== undefined && popup) this.tree.focusAt(popup, index)
    if (wasOpen) return
    const { signal } = end
    const stopOutside = observeInteractOutside(() => [root], () => this.close())
    const leaveStack = pushOverlayLayer({ element: root!, close: () => this.close(true) })
    signal.addEventListener('abort', () => { stopOutside(); leaveStack() }, { once: true })
    root!.ownerDocument.defaultView?.addEventListener('blur', () => this.close(), { signal })
    this.options.onOpenChange?.(true)
  }

  private finish() {
    this.tree.reset()
    this.open?.end.abort()
    this.open = undefined
  }

  private close(restoreFocus = false) {
    const { open, popup } = this
    if (!open) return
    // First, because focus would be lost together with the menu.
    if (restoreFocus || popup?.contains(document.activeElement)) {
      this.buttons.find(button => button.dataset.key === open.key)?.focus({ preventScroll: true })
    }
    this.finish()
    this.render()
    this.options.onOpenChange?.(false)
  }

  private barKeydown(event: KeyboardEvent) {
    const button = this.buttonOf(event.target)
    if (!button || !isPlainKey(event)) return
    const { buttons } = this
    const index = buttons.indexOf(button)
    const step = inlineArrowStep(event.key, button)
    const go = (next: HTMLElement | undefined) => {
      if (this.open && next) this.show(next)
      else next?.focus()
    }
    if (event.key === 'Tab') return this.close()
    if (step) go(buttons[(index + step + buttons.length) % buttons.length])
    else if (event.key === 'Home') go(buttons[0])
    else if (event.key === 'End') go(buttons.at(-1))
    else if (event.key === 'ArrowUp') this.show(button, -1)
    else if (event.key === 'ArrowDown') this.show(button, 0)
    else if (event.key === 'Enter' || event.key === ' ') {
      if (!event.repeat) this.show(button, 0)
    } else if (event.key.length === 1) {
      go(this.tree.typeAhead(event, buttons, index, item => this.items.find(({ key }) => key === item.dataset.key)?.label))
    } else return
    event.preventDefault()
    // A dialog or a list around the bar must not react as well.
    event.stopPropagation()
  }
}
