import { CollectionController } from './collection.js'
import { isRtl } from './direction.js'
import { observeInteractOutside } from './interact-outside.js'
import { isTopOverlayLayer, pushOverlayLayer, removeOverlayLayer } from './overlay-queue.js'
import type { SemanticColor } from './types.js'

export interface SwipeActionItem {
  id: string
  label: string
  color?: SemanticColor
  destructive?: boolean
  disabled?: boolean
}

export interface SwipeActionsOptions {
  /** Actions revealed when swiping from the inline-start edge (or right in LTR). */
  leadingActions?: readonly SwipeActionItem[]
  /** Actions revealed when swiping from the inline-end edge (or left in LTR). */
  trailingActions?: readonly SwipeActionItem[]
  /** Accessible label for the overflow menu trigger that exposes the same actions. Defaults to "More actions". */
  menuLabel?: string
  /** Swipe distance in pixels required to snap open. Defaults to 56. */
  threshold?: number
  disabled?: boolean
  disableAnimation?: boolean
  onAction?: (id: string, action: SwipeActionItem) => void
}

let nextSwipeActionsId = 0

/**
 * Framework-free controller for swipe-revealed row actions paired with an accessible
 * menu exposing the exact same actions via CollectionController (item 599).
 * Private horizontal pointer swipe helper is a second-pass candidate for interaction-hooks (634).
 */
export class SwipeActionsController {
  private readonly id = `um-swipe-actions-${++nextSwipeActionsId}`
  private readonly anchorName = `--swipe-menu-${nextSwipeActionsId}`
  private events: AbortController | undefined
  private stopOutside: (() => void) | undefined
  private menuCollection: CollectionController | undefined
  private menuOpen = false
  private revealedSide: 'none' | 'leading' | 'trailing' = 'none'
  private offset = 0
  private dragging = false
  private dragPointerId: number | undefined
  private startX = 0
  private startY = 0
  private originOffset = 0
  private lockedHorizontal: boolean | undefined

  private leadingEl!: HTMLDivElement
  private trailingEl!: HTMLDivElement
  private surfaceEl!: HTMLDivElement
  private menuBtn!: HTMLButtonElement
  private menuEl!: HTMLDivElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => SwipeActionsOptions,
  ) {}

  private get doc(): Document { return this.root.ownerDocument }

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()

    this.surfaceEl.addEventListener('pointerdown', event => {
      const opts = this.readOptions()
      if (opts.disabled || event.button !== 0) return
      const target = event.target instanceof Element ? event.target : null
      if (target?.closest('button, a, input, select, textarea')) return
      this.dragging = true
      this.dragPointerId = event.pointerId
      this.startX = event.clientX
      this.startY = event.clientY
      this.originOffset = this.offset
      this.lockedHorizontal = undefined
      this.root.dataset.swiping = 'true'
      try { this.surfaceEl.setPointerCapture?.(event.pointerId) } catch { /* jsdom */ }
    }, { signal })

    this.doc.addEventListener('pointermove', event => {
      if (!this.dragging || event.pointerId !== this.dragPointerId) return
      const dx = event.clientX - this.startX
      const dy = event.clientY - this.startY
      if (this.lockedHorizontal === undefined) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
        this.lockedHorizontal = Math.abs(dx) >= Math.abs(dy)
        if (!this.lockedHorizontal) {
          this.cancelDrag()
          return
        }
      }
      const opts = this.readOptions()
      const rtlSign = isRtl(this.root) ? -1 : 1
      const logicalDelta = dx * rtlSign
      const maxLeading = (opts.leadingActions?.length ?? 0) > 0 ? 120 : 0
      const maxTrailing = (opts.trailingActions?.length ?? 0) > 0 ? 120 : 0
      const next = Math.max(-maxTrailing, Math.min(maxLeading, this.originOffset + logicalDelta))
      this.setOffset(next)
    }, { signal })

    const endDrag = (event: PointerEvent) => {
      if (!this.dragging || event.pointerId !== this.dragPointerId) return
      const opts = this.readOptions()
      const threshold = opts.threshold ?? 56
      this.cancelDrag()
      if (this.offset >= threshold && (opts.leadingActions?.length ?? 0) > 0) {
        this.revealedSide = 'leading'
        this.setOffset(96)
      } else if (this.offset <= -threshold && (opts.trailingActions?.length ?? 0) > 0) {
        this.revealedSide = 'trailing'
        this.setOffset(-96)
      } else {
        this.closeSwipe()
      }
      this.syncAriaState()
    }
    this.doc.addEventListener('pointerup', endDrag, { signal })
    this.doc.addEventListener('pointercancel', endDrag, { signal })

    const handleTrayClick = (event: Event) => {
      const btn = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-swipe-action]') : null
      if (!btn || btn.disabled) return
      this.triggerAction(btn.dataset.swipeAction!)
    }
    this.leadingEl.addEventListener('click', handleTrayClick, { signal })
    this.trailingEl.addEventListener('click', handleTrayClick, { signal })

    this.menuBtn.addEventListener('click', event => {
      event.stopPropagation()
      this.setMenuOpen(!this.menuOpen)
    }, { signal })

    this.menuBtn.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        if (!this.menuOpen) this.setMenuOpen(true)
      }
    }, { signal })

    this.doc.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (this.menuOpen && isTopOverlayLayer(this.doc, `${this.id}-menu`)) {
        event.preventDefault()
        event.stopPropagation()
        this.setMenuOpen(false)
        this.menuBtn.focus({ preventScroll: true })
        return
      }
      if (this.revealedSide !== 'none' && this.root.contains(this.doc.activeElement)) {
        event.preventDefault()
        this.closeSwipe()
      }
    }, { signal })

    this.sync()
  }

  disconnect() {
    this.stopOutside?.()
    this.stopOutside = undefined
    this.events?.abort()
    this.events = undefined
    removeOverlayLayer(this.doc, `${this.id}-menu`)
    this.menuOpen = false
    this.cancelDrag()
    this.closeSwipe()
  }

  closeSwipe() {
    this.revealedSide = 'none'
    this.setOffset(0)
    this.syncAriaState()
  }

  get state(): { side: 'none' | 'leading' | 'trailing'; offset: number; menuOpen: boolean } {
    return { side: this.revealedSide, offset: this.offset, menuOpen: this.menuOpen }
  }

  sync() {
    if (!this.surfaceEl) return
    const opts = this.readOptions()
    const leading = opts.leadingActions ?? []
    const trailing = opts.trailingActions ?? []
    const allActions = [...leading, ...trailing]

    if (opts.disableAnimation) this.root.setAttribute('data-disable-animation', '')
    else this.root.removeAttribute('data-disable-animation')

    this.renderTray(this.leadingEl, leading)
    this.renderTray(this.trailingEl, trailing)

    this.menuBtn.hidden = allActions.length === 0
    this.menuBtn.disabled = Boolean(opts.disabled)
    this.menuBtn.setAttribute('aria-label', opts.menuLabel || 'More actions')
    this.menuBtn.setAttribute('aria-expanded', String(this.menuOpen))

    this.renderMenu(allActions)
    this.syncAriaState()
  }

  private allActions(): SwipeActionItem[] {
    const opts = this.readOptions()
    return [...(opts.leadingActions ?? []), ...(opts.trailingActions ?? [])]
  }

  private triggerAction(id: string) {
    const action = this.allActions().find(item => item.id === id)
    if (!action || action.disabled) return
    this.setMenuOpen(false)
    this.closeSwipe()
    this.readOptions().onAction?.(id, action)
  }

  private setMenuOpen(open: boolean) {
    if (this.menuOpen === open) return
    this.menuOpen = open
    this.menuBtn.setAttribute('aria-expanded', String(open))
    this.menuEl.hidden = !open
    const anyMenu = this.menuEl as HTMLElement & { showPopover?: () => void; hidePopover?: () => void }
    if (open) {
      if (typeof anyMenu.showPopover === 'function') {
        if (!this.menuEl.hasAttribute('popover')) this.menuEl.setAttribute('popover', 'manual')
        try { anyMenu.showPopover() } catch { /* already open */ }
      }
      pushOverlayLayer(this.doc, {
        id: `${this.id}-menu`,
        element: this.menuEl,
        close: () => {
          this.setMenuOpen(false)
          this.menuBtn.focus({ preventScroll: true })
        },
      })
      this.stopOutside?.()
      this.stopOutside = observeInteractOutside(
        () => [this.menuEl, this.menuBtn],
        () => this.setMenuOpen(false),
      )
      const firstEnabled = this.menuEl.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')
      firstEnabled?.focus({ preventScroll: true })
    } else {
      if (typeof anyMenu.hidePopover === 'function') {
        try { anyMenu.hidePopover() } catch { /* already closed */ }
      }
      this.stopOutside?.()
      this.stopOutside = undefined
      removeOverlayLayer(this.doc, `${this.id}-menu`)
    }
  }

  private setOffset(value: number) {
    this.offset = Math.round(value)
    this.root.style.setProperty('--swipe-offset', `${this.offset}px`)
  }

  private cancelDrag() {
    if (!this.dragging) return
    if (this.dragPointerId !== undefined) {
      try { this.surfaceEl.releasePointerCapture?.(this.dragPointerId) } catch { /* ignore */ }
    }
    this.dragging = false
    this.dragPointerId = undefined
    this.lockedHorizontal = undefined
    delete this.root.dataset.swiping
  }

  private syncAriaState() {
    this.root.dataset.revealed = this.revealedSide
    if (!this.leadingEl || !this.trailingEl) return
    this.leadingEl.setAttribute('aria-hidden', String(this.revealedSide !== 'leading'))
    this.trailingEl.setAttribute('aria-hidden', String(this.revealedSide !== 'trailing'))
    for (const btn of this.leadingEl.querySelectorAll<HTMLButtonElement>('button')) {
      btn.tabIndex = this.revealedSide === 'leading' ? 0 : -1
    }
    for (const btn of this.trailingEl.querySelectorAll<HTMLButtonElement>('button')) {
      btn.tabIndex = this.revealedSide === 'trailing' ? 0 : -1
    }
  }

  private renderTray(container: HTMLDivElement, actions: readonly SwipeActionItem[]) {
    const doc = this.doc
    container.hidden = actions.length === 0
    container.replaceChildren(...actions.map(action => {
      const btn = doc.createElement('button')
      btn.type = 'button'
      btn.className = 'swipe-actions-btn'
      btn.dataset.swipeAction = action.id
      btn.dataset.color = action.destructive ? 'danger' : (action.color ?? 'default')
      btn.disabled = Boolean(action.disabled)
      btn.textContent = action.label
      return btn
    }))
  }

  private renderMenu(actions: readonly SwipeActionItem[]) {
    const doc = this.doc
    this.menuEl.replaceChildren(...actions.map(action => {
      const item = doc.createElement('button')
      item.type = 'button'
      item.className = 'menu-item swipe-actions-menu-item'
      item.setAttribute('role', 'menuitem')
      item.setAttribute('data-collection-item', '')
      item.dataset.key = action.id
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

    this.menuCollection?.update({
      selectionMode: 'none',
      onAction: key => this.triggerAction(key),
      onClose: reason => {
        this.setMenuOpen(false)
        if (reason !== 'tab') this.menuBtn.focus({ preventScroll: true })
      },
    })
  }

  private build() {
    const doc = this.doc
    const existingContent = this.root.querySelector<HTMLElement>('.swipe-actions-content')

    const track = doc.createElement('div')
    track.className = 'swipe-actions-track'

    this.leadingEl = doc.createElement('div')
    this.leadingEl.className = 'swipe-actions-tray swipe-actions-leading'

    this.trailingEl = doc.createElement('div')
    this.trailingEl.className = 'swipe-actions-tray swipe-actions-trailing'

    this.surfaceEl = doc.createElement('div')
    this.surfaceEl.className = 'swipe-actions-surface'

    const content = existingContent ?? doc.createElement('div')
    content.className = 'swipe-actions-content'

    this.menuBtn = doc.createElement('button')
    this.menuBtn.type = 'button'
    this.menuBtn.className = 'swipe-actions-menu-trigger'
    this.menuBtn.style.setProperty('anchor-name', this.anchorName)
    this.menuBtn.setAttribute('aria-haspopup', 'menu')
    this.menuBtn.setAttribute('aria-controls', `${this.id}-menu`)
    const dots = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
    dots.setAttribute('aria-hidden', 'true')
    dots.setAttribute('viewBox', '0 0 24 24')
    dots.setAttribute('fill', 'currentColor')
    for (const cy of ['5', '12', '19']) {
      const c = doc.createElementNS('http://www.w3.org/2000/svg', 'circle')
      c.setAttribute('cx', '12')
      c.setAttribute('cy', cy)
      c.setAttribute('r', '2')
      dots.append(c)
    }
    this.menuBtn.append(dots)

    this.surfaceEl.append(content, this.menuBtn)
    track.append(this.leadingEl, this.trailingEl, this.surfaceEl)

    this.menuEl = doc.createElement('div')
    this.menuEl.id = `${this.id}-menu`
    this.menuEl.className = 'popover menu swipe-actions-menu'
    if (typeof (this.menuEl as HTMLElement & { showPopover?: () => void }).showPopover === 'function') {
      this.menuEl.setAttribute('popover', 'manual')
    }
    this.menuEl.style.setProperty('position-anchor', this.anchorName)
    this.menuEl.setAttribute('role', 'menu')
    this.menuEl.setAttribute('data-collection', '')
    this.menuEl.hidden = true

    const signal = this.events!.signal
    this.menuCollection = new CollectionController(this.menuEl, 'menu')
    this.menuEl.addEventListener('click', event => this.menuCollection?.click(event), { signal })
    this.menuEl.addEventListener('keydown', event => this.menuCollection?.keydown(event), { signal })
    this.menuEl.addEventListener('focusin', event => this.menuCollection?.focusIn(event), { signal })
    this.menuEl.addEventListener('focusout', event => this.menuCollection?.focusOut(event), { signal })

    this.root.replaceChildren(track, this.menuEl)
  }
}
