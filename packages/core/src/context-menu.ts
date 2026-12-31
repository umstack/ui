import { syncPopover } from './catalog-picker.js'
import { isRtl } from './direction.js'
import { isEditable } from './editable.js'
import { labelTable } from './i18n/labels.js'
import { observeInteractOutside } from './interact-outside.js'
import { observeLongPress } from './long-press.js'
import { MenuTree } from './menu-tree.js'
import type { ContextMenuItem } from './menu-tree.js'
import { pushOverlayLayer } from './overlay-stack.js'
import { SlotController } from './slot-controller.js'
import type { SlotOptions } from './slot-controller.js'
import { renderView, viewAttributes, viewChildren } from './view.js'

export type { ContextMenuItem } from './menu-tree.js'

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

const pageMargin = 8

interface OpenMenu {
  x: number
  y: number
  target: Element
  /** Where focus was. */
  origin: Element | null
  end: AbortController
}

/** A menu that opens at the pointer with a right click, a long press of a finger, or Shift+F10. */
export class ContextMenuController extends SlotController<ContextMenuOptions> {
  private open: OpenMenu | undefined
  private readonly tree = new MenuTree({
    idPrefix: () => this.idPrefix,
    items: () => this.options.items,
    locale: () => this.options.i18n?.locale,
    render: () => this.render(),
    close: () => this.close(true),
    action: key => {
      const { target } = this.open!
      // Closed first: the action may open a dialog, which takes the focus.
      this.close(true)
      this.options.onAction?.({ key, target })
    },
  })

  private get popup() { return this.part('context-menu-popup') }

  protected rootAttributes() { return { 'data-open': this.open !== undefined } }

  protected updated() {
    const { popup, options } = this
    if (!popup) return
    if (this.open && (options.disabled || !options.items?.length)) return this.close(true)
    const { open } = this
    const label = options.label ?? contextMenuLabels(options.labels, options.i18n).menu
    renderView(popup, {
      attributes: viewAttributes({ ...this.tree.menuAttributes('menu', label, open !== undefined), style: { '--context-menu-x': `${open?.x ?? 0}px`, '--context-menu-y': `${open?.y ?? 0}px` } }),
      children: viewChildren(open && this.tree.rows()),
    })
    syncPopover(popup, open !== undefined)
    this.tree.showSubmenus(popup)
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
      if (isInside(event)) return this.tree.keydown(event)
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
      this.tree.press(event.target)
    }, { signal })
    root.addEventListener('pointermove', event => {
      if (event.pointerType === 'mouse' && isInside(event)) this.tree.hover(event.target)
    }, { signal })
  }

  private get isOff(): boolean { return Boolean(this.options.disabled) || !this.options.items?.length }

  private show(target: Element, x: number, y: number, isKeyboard = false) {
    const origin = this.open?.origin ?? document.activeElement
    const wasOpen = this.open !== undefined
    this.finish()
    const end = new AbortController()
    const { signal } = end
    this.open = { x, y, target, origin, end }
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
    if (isKeyboard) this.tree.focusAt(popup, 0)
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
    this.tree.reset()
    this.open?.end.abort()
    this.open = undefined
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
}
