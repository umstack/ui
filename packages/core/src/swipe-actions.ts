import { CollectionController } from './collection.js'
import { isRtl } from './direction.js'
import type { I18nContextValue } from './i18n/context.js'
import { englishI18n } from './i18n/labels.js'
import { observeInteractOutside } from './interact-outside.js'
import { createButton, hidePanel, KeyedContent, showPanel } from './overlay-parts.js'
import { isEscapeRequest, pushOverlayLayer } from './overlay-stack.js'
import type { SemanticColor } from './types.js'

export interface SwipeActionItem {
  id: string
  label: string
  color?: SemanticColor
  destructive?: boolean
  disabled?: boolean
}

export interface SwipeActionsOptions {
  /** Actions at the start of the row: a swipe to the right shows them, or to the left in right-to-left text. */
  leadingActions?: readonly SwipeActionItem[]
  /** Actions at the end of the row. */
  trailingActions?: readonly SwipeActionItem[]
  /** Name of the button and menu with the same actions. Include the row, such as "Actions for Invoice 12". */
  menuLabel?: string
  /** Swipe distance in pixels that keeps the actions open. Defaults to 56. */
  threshold?: number
  disabled?: boolean
  disableAnimation?: boolean
  onAction?: (id: string, action: SwipeActionItem) => void
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

export type SwipeActionsSide = 'none' | 'leading' | 'trailing'

/** Movement that decides between a swipe and scrolling. */
const SLOP = 8
/** Used until the trays have a layout. */
const BUTTON_WIDTH = 72
const SIDES = ['leading', 'trailing'] as const

let nextSwipeActionsId = 0

/** Row actions behind a swipe, and the same actions in a menu for everyone who does not swipe. */
export class SwipeActionsController {
  private readonly id = `um-swipe-actions-${++nextSwipeActionsId}`
  private readonly anchorName = `--swipe-menu-${nextSwipeActionsId}`
  private events: AbortController | undefined
  private releaseMenu: (() => void) | undefined
  private stopOutside: (() => void) | undefined
  private side: SwipeActionsSide = 'none'
  private offset = 0
  private swipe: { pointerId: number; x: number; y: number; origin: number; active: boolean } | undefined

  private trays!: Record<'leading' | 'trailing', HTMLDivElement>
  private trayContent!: Record<'leading' | 'trailing', KeyedContent>
  private surfaceEl!: HTMLDivElement
  private menuBtn!: HTMLButtonElement
  private menuEl!: HTMLDivElement
  private menuContent!: KeyedContent
  private menuCollection!: CollectionController

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => SwipeActionsOptions,
  ) {}

  private get doc(): Document { return this.root.ownerDocument }
  private get menuOpen() { return this.releaseMenu !== undefined }

  get state(): { side: SwipeActionsSide; offset: number; menuOpen: boolean } {
    return { side: this.side, offset: this.offset, menuOpen: this.menuOpen }
  }

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build(signal)

    this.surfaceEl.addEventListener('pointerdown', event => {
      // A mouse selects text and has the menu.
      if (this.swipe || event.pointerType === 'mouse' || !event.isPrimary || this.readOptions().disabled) return
      if (event.target instanceof Element && event.target.closest('input, select, textarea, [contenteditable]')) return
      this.swipe = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, origin: this.offset, active: false }
    }, { signal })
    this.doc.addEventListener('pointermove', event => this.moveSwipe(event), { signal })
    this.doc.addEventListener('pointerup', event => this.endSwipe(event, false), { signal })
    // The browser took the finger over for scrolling, so this was not a swipe.
    this.doc.addEventListener('pointercancel', event => this.endSwipe(event, true), { signal })

    const onTrayClick = (event: Event) => {
      const id = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-swipe-action]')?.dataset.swipeAction : undefined
      if (id !== undefined) this.runAction(id)
    }
    for (const side of SIDES) this.trays[side].addEventListener('click', onTrayClick, { signal })
    this.menuBtn.addEventListener('click', () => this.setMenuOpen(!this.menuOpen), { signal })
    this.menuBtn.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
      event.preventDefault()
      this.setMenuOpen(true)
    }, { signal })
    this.root.addEventListener('keydown', event => {
      if (this.side === 'none' || this.menuOpen || !isEscapeRequest(event)) return
      event.preventDefault()
      this.closeSwipe()
    }, { signal })
    this.sync()
  }

  disconnect() {
    this.events?.abort()
    this.events = undefined
    this.setMenuOpen(false)
    this.swipe = undefined
    delete this.root.dataset.swiping
    if (this.trays) this.reveal('none')
  }

  closeSwipe() { if (this.trays) this.reveal('none') }

  sync() {
    if (!this.events) return
    const options = this.readOptions()
    const { t } = options.i18n ?? englishI18n
    this.root.toggleAttribute('data-disable-animation', Boolean(options.disableAnimation))
    for (const side of SIDES) {
      const actions = this.actions(side)
      this.trays[side].hidden = actions.length === 0
      this.trayContent[side].render(actions, () => actions.map(action => {
        const button = createButton(this.doc, 'swipe-actions-btn')
        button.dataset.swipeAction = button.dataset.focusKey = action.id
        button.dataset.color = action.destructive ? 'danger' : action.color ?? 'default'
        button.disabled = Boolean(action.disabled)
        button.textContent = action.label
        return button
      }))
    }

    const all = SIDES.flatMap(side => this.actions(side))
    const label = options.menuLabel || t('swipeActions.menu', 'More actions')
    this.menuBtn.hidden = all.length === 0
    this.menuBtn.disabled = Boolean(options.disabled)
    this.menuBtn.setAttribute('aria-label', label)
    this.menuEl.setAttribute('aria-label', label)
    this.renderMenu(all)
    if (options.disabled || (this.side !== 'none' && this.actions(this.side).length === 0)) this.reveal('none')
    if (options.disabled || all.length === 0) this.setMenuOpen(false)
  }

  private actions(side: 'leading' | 'trailing') { return this.readOptions()[`${side}Actions`] ?? [] }

  private runAction(id: string) {
    const action = SIDES.flatMap(side => this.actions(side)).find(item => item.id === id)
    if (!action || action.disabled) return
    this.setMenuOpen(false)
    this.reveal('none')
    this.readOptions().onAction?.(id, action)
  }

  private trayWidth(side: 'leading' | 'trailing') {
    return this.trays[side].offsetWidth || this.actions(side).length * BUTTON_WIDTH
  }

  private moveSwipe(event: PointerEvent) {
    const { swipe } = this
    if (!swipe || event.pointerId !== swipe.pointerId) return
    const x = event.clientX - swipe.x
    if (!swipe.active) {
      const y = event.clientY - swipe.y
      if (Math.abs(x) < SLOP && Math.abs(y) < SLOP) return
      if (Math.abs(x) <= Math.abs(y)) {
        this.swipe = undefined
        return
      }
      swipe.active = true
      this.root.dataset.swiping = 'true'
      if (event.isTrusted) this.surfaceEl.setPointerCapture(event.pointerId)
    }
    const inline = swipe.origin + (isRtl(this.root) ? -x : x)
    this.setOffset(Math.max(-this.trayWidth('trailing'), Math.min(this.trayWidth('leading'), inline)))
  }

  private endSwipe(event: PointerEvent, cancelled: boolean) {
    const { swipe } = this
    if (!swipe || event.pointerId !== swipe.pointerId) return
    this.swipe = undefined
    if (!swipe.active) return
    delete this.root.dataset.swiping
    if (cancelled) {
      this.reveal(this.side)
      return
    }
    const wanted = this.readOptions().threshold ?? 56
    const side = this.offset > 0 ? 'leading' : 'trailing'
    this.reveal(this.offset !== 0 && Math.abs(this.offset) >= Math.min(wanted, this.trayWidth(side)) ? side : 'none')
  }

  private reveal(side: SwipeActionsSide) {
    const hadFocus = this.side !== side && this.side !== 'none' && this.trays[this.side].contains(this.doc.activeElement)
    this.side = side
    this.root.dataset.revealed = side
    this.setOffset(side === 'none' ? 0 : side === 'leading' ? this.trayWidth(side) : -this.trayWidth(side))
    for (const tray of SIDES) this.trays[tray].toggleAttribute('inert', tray !== side)
    if (hadFocus) this.menuBtn.focus({ preventScroll: true })
    if (side === 'none') {
      this.stopOutside?.()
      this.stopOutside = undefined
    } else {
      this.stopOutside ??= observeInteractOutside(() => [this.root], () => this.reveal('none'))
    }
  }

  private setOffset(value: number) {
    this.offset = Math.round(value)
    this.root.style.setProperty('--swipe-offset', `${this.offset}px`)
  }

  private setMenuOpen(open: boolean) {
    if (open === this.menuOpen) return
    if (!open) {
      this.releaseMenu?.()
      this.releaseMenu = undefined
      this.menuBtn.setAttribute('aria-expanded', 'false')
      // Focus stays where the person already moved it, for example with a press outside.
      if (this.menuEl.contains(this.doc.activeElement)) this.menuBtn.focus({ preventScroll: true })
      hidePanel(this.menuEl)
      return
    }
    showPanel(this.menuEl)
    const popLayer = pushOverlayLayer({ element: this.menuEl, close: () => this.setMenuOpen(false) })
    const stopOutside = observeInteractOutside(() => [this.menuEl, this.menuBtn], () => this.setMenuOpen(false))
    this.releaseMenu = () => { popLayer(); stopOutside() }
    this.menuBtn.setAttribute('aria-expanded', 'true')
    this.menuEl.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')?.focus({ preventScroll: true })
  }

  private renderMenu(actions: readonly SwipeActionItem[]) {
    this.menuContent.render(actions, () => actions.map(action => {
      const item = createButton(this.doc, 'menu-item swipe-actions-menu-item')
      item.setAttribute('role', 'menuitem')
      item.setAttribute('data-collection-item', '')
      item.dataset.key = item.dataset.focusKey = action.id
      item.dataset.textValue = action.label
      if (action.destructive) item.dataset.color = 'danger'
      if (action.disabled) {
        item.setAttribute('data-item-disabled', '')
        item.setAttribute('aria-disabled', 'true')
        item.disabled = true
      }
      item.textContent = action.label
      return item
    }))
    this.menuCollection.update({
      selectionMode: 'none',
      onAction: key => this.runAction(key),
      onClose: () => this.setMenuOpen(false),
    })
  }

  private build(signal: AbortSignal) {
    const { doc } = this
    // The application renders this part, so it is moved and never replaced.
    const content = this.root.querySelector<HTMLElement>('.swipe-actions-content') ?? doc.createElement('div')
    content.classList.add('swipe-actions-content')

    const createTray = (side: 'leading' | 'trailing') => {
      const tray = doc.createElement('div')
      tray.className = `swipe-actions-tray swipe-actions-${side}`
      return tray
    }
    this.trays = { leading: createTray('leading'), trailing: createTray('trailing') }
    this.trayContent = { leading: new KeyedContent(this.trays.leading), trailing: new KeyedContent(this.trays.trailing) }

    this.menuBtn = createButton(doc, 'swipe-actions-menu-trigger')
    this.menuBtn.style.setProperty('anchor-name', this.anchorName)
    this.menuBtn.setAttribute('aria-haspopup', 'menu')
    this.menuBtn.setAttribute('aria-expanded', 'false')
    this.menuBtn.setAttribute('aria-controls', `${this.id}-menu`)
    const dots = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
    dots.setAttribute('aria-hidden', 'true')
    dots.setAttribute('viewBox', '0 0 24 24')
    dots.setAttribute('fill', 'currentColor')
    dots.append(...[5, 12, 19].map(y => {
      const dot = doc.createElementNS('http://www.w3.org/2000/svg', 'circle')
      dot.setAttribute('cx', '12')
      dot.setAttribute('cy', String(y))
      dot.setAttribute('r', '2')
      return dot
    }))
    this.menuBtn.append(dots)

    this.surfaceEl = doc.createElement('div')
    this.surfaceEl.className = 'swipe-actions-surface'
    this.surfaceEl.append(content, this.menuBtn)
    const track = doc.createElement('div')
    track.className = 'swipe-actions-track'
    track.append(this.trays.leading, this.surfaceEl, this.trays.trailing)

    const menu = this.menuEl = doc.createElement('div')
    menu.id = `${this.id}-menu`
    menu.className = 'popover menu swipe-actions-menu'
    menu.style.setProperty('position-anchor', this.anchorName)
    menu.setAttribute('role', 'menu')
    menu.setAttribute('data-collection', '')
    menu.hidden = true
    this.menuContent = new KeyedContent(menu)
    this.menuCollection = new CollectionController(menu, 'menu')
    menu.addEventListener('click', event => this.menuCollection.click(event), { signal })
    menu.addEventListener('keydown', event => this.menuCollection.keydown(event), { signal })
    menu.addEventListener('focusin', event => this.menuCollection.focusIn(event), { signal })
    menu.addEventListener('focusout', event => this.menuCollection.focusOut(event), { signal })
    this.root.replaceChildren(track, menu)
    this.reveal('none')
  }
}
