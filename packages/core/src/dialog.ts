import {
  acquireOverlayScrollLock,
  getDialogQueue,
  isTopOverlayLayer,
  pushOverlayLayer,
  releaseOverlayScrollLock,
  removeOverlayLayer,
  type OverlayPriority,
  type OverlayQueue,
} from './overlay-queue.js'

export type DialogCloseReason = 'escape' | 'backdrop' | 'action' | 'native' | 'programmatic'
export interface DialogCloseDetails {
  reason: DialogCloseReason
  returnValue: string
}
export interface DialogOptions {
  open: boolean
  /** When false, opens as a non-blocking dialog (`show()`) without backdrop, scroll lock, or focus trap. Defaults to true. */
  modal?: boolean
  /** When true or given an OverlayQueue, waits until no other queued dialog is open before opening. */
  queue?: boolean | OverlayQueue
  queuePriority?: OverlayPriority
  /** Allow dragging the dialog by its header (or `[data-dialog-drag-handle]`) with pointer or arrow keys. */
  movable?: boolean
  dismissable?: boolean
  keyboardDismissDisabled?: boolean
  label?: string
  labelledBy?: string
  describedBy?: string
  headingSelector?: string
  bodySelector?: string
  initialFocus?: string | (() => HTMLElement | null | undefined)
  restoreFocus?: boolean
  /**
   * A `command="show-modal"` button asks to open the dialog, or already opened it before the page's
   * scripts ran (`source` is then `null`). The owner accepts by setting `open`.
   */
  onRequestOpen?: (source: Element | null) => void
  onRequestClose?: (reason: DialogCloseReason, returnValue: string) => void
  onClose?: (reason: DialogCloseReason, returnValue: string) => void
}

const DRAG_INTERACTIVE = 'button, input, select, textarea, a[href], [contenteditable], [data-dialog-close]'

/** Resolve current tab stops on demand so dynamically disabled/hidden fields are respected. */
function dialogTabStops(dialog: HTMLDialogElement): HTMLElement[] {
  const candidates = [...dialog.querySelectorAll<HTMLElement>(
    'button, input, select, textarea, a[href], area[href], summary, iframe, [tabindex], [contenteditable]',
  )].filter(node => (node.tabIndex >= 0 || node.isContentEditable && !node.hasAttribute('tabindex'))
    && node.closest('dialog') === dialog
    && !node.matches(':disabled, input[type="hidden"]')
    && !node.closest('[hidden], [inert]')
    && getComputedStyle(node).visibility !== 'hidden'
    && node.getClientRects().length > 0)

  // A native radio group contributes its checked radio (or first enabled radio) to tab order.
  const groups = new Map<HTMLFormElement | null, Map<string, HTMLInputElement>>()
  for (const node of candidates) {
    if (!(node instanceof HTMLInputElement) || node.type !== 'radio' || !node.name) continue
    let formGroups = groups.get(node.form)
    if (!formGroups) groups.set(node.form, formGroups = new Map())
    if (!formGroups.has(node.name) || node.checked) formGroups.set(node.name, node)
  }
  return candidates.filter(node => !(node instanceof HTMLInputElement)
    || node.type !== 'radio' || !node.name || groups.get(node.form)?.get(node.name) === node)
    .sort((a, b) => (a.tabIndex > 0 ? a.tabIndex : Infinity) - (b.tabIndex > 0 ? b.tabIndex : Infinity))
}

/** Native modal/non-modal lifecycle shared by dialog renderers; the owner controls the open state. */
export class DialogController {
  private options: DialogOptions = { open: false }
  private wasOpen = false
  private openedAsModal = true
  private previousFocus: HTMLElement | undefined
  private opener: HTMLElement | undefined
  private updated = false
  /** Opened by a command button before scripts ran, and not yet accepted by the owner. */
  private unclaimed = false
  private pendingCloses = 0
  private reason: DialogCloseReason = 'programmatic'
  private returnValue: string | undefined
  private pointerStartedOutside = false
  private activeQueue: OverlayQueue | undefined
  private offsetX = 0
  private offsetY = 0
  private dragging = false
  private dragPointerId: number | undefined
  private dragStartX = 0
  private dragStartY = 0
  private dragOriginX = 0
  private dragOriginY = 0
  private dragHandle: HTMLElement | undefined
  private dragHandleAddedTabIndex = false
  private signal: AbortSignal | undefined

  constructor(readonly dialog: HTMLDialogElement, private id: string) {}

  private get doc(): Document { return this.dialog.ownerDocument }
  private get isModal(): boolean { return this.options.modal !== false }

  connect(signal: AbortSignal) {
    this.signal = signal
    const dialog = this.dialog
    const doc = this.doc

    dialog.addEventListener('keydown', event => {
      if (event.key === 'Tab') {
        if (!this.openedAsModal || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey
          || !dialog.open || !(event.target instanceof Element) || event.target.closest('dialog') !== dialog) return
        const stops = dialogTabStops(dialog)
        const first = stops[0]
        const last = stops.at(-1)
        const active = doc.activeElement
        const atBoundary = event.shiftKey ? active === first : active === last
        if (!first || atBoundary || active === dialog) {
          event.preventDefault()
          ;(event.shiftKey ? last ?? dialog : first ?? dialog).focus({ preventScroll: true })
        }
        return
      }

      if (this.options.movable && this.dragHandle && event.target === this.dragHandle && !event.defaultPrevented) {
        const step = event.shiftKey ? 48 : 16
        // rtl: ArrowLeft/ArrowRight move a floating window physically left/right on screen
        if (event.key === 'ArrowLeft') { event.preventDefault(); this.setOffset(this.offsetX - step, this.offsetY); return }
        if (event.key === 'ArrowRight') { event.preventDefault(); this.setOffset(this.offsetX + step, this.offsetY); return }
        if (event.key === 'ArrowUp') { event.preventDefault(); this.setOffset(this.offsetX, this.offsetY - step); return }
        if (event.key === 'ArrowDown') { event.preventDefault(); this.setOffset(this.offsetX, this.offsetY + step); return }
        if (event.key === 'Home') { event.preventDefault(); this.resetPosition(); return }
      }
    }, { signal })

    // Document-level Escape handler enforces LIFO order across nested overlays
    // and enables Escape dismissal for non-modal dialogs (which do not fire `cancel`).
    doc.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented || !dialog.open) return
      if (!isTopOverlayLayer(doc, this.id)) return
      event.preventDefault()
      event.stopPropagation()
      if (this.openedAsModal) {
        dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
      } else if (!this.options.keyboardDismissDisabled) {
        this.requestClose('escape')
      }
    }, { signal })

    dialog.addEventListener('cancel', event => {
      if (event.defaultPrevented) return
      event.preventDefault()
      if (!isTopOverlayLayer(doc, this.id)) return
      if (!this.options.keyboardDismissDisabled) this.requestClose('escape')
    }, { signal })

    dialog.addEventListener('pointerdown', event => {
      this.pointerStartedOutside = this.openedAsModal && event.target === dialog && this.outside(event)
      if (!this.options.movable || !dialog.open || event.button !== 0) return
      const target = event.target instanceof Element ? event.target : null
      if (!target || target.closest(DRAG_INTERACTIVE)) return
      const handle = this.resolveDragHandle()
      if (!handle || !handle.contains(target)) return
      this.dragging = true
      this.dragPointerId = event.pointerId
      this.dragStartX = event.clientX
      this.dragStartY = event.clientY
      this.dragOriginX = this.offsetX
      this.dragOriginY = this.offsetY
      dialog.dataset.dragging = 'true'
      try { handle.setPointerCapture?.(event.pointerId) } catch { /* jsdom or synthetic events */ }
    }, { signal })

    doc.addEventListener('pointermove', event => {
      if (!this.dragging || event.pointerId !== this.dragPointerId) return
      this.setOffset(
        this.dragOriginX + (event.clientX - this.dragStartX),
        this.dragOriginY + (event.clientY - this.dragStartY),
      )
    }, { signal })

    const endDrag = (event: PointerEvent) => {
      if (!this.dragging || event.pointerId !== this.dragPointerId) return
      this.stopDrag()
    }
    doc.addEventListener('pointerup', endDrag, { signal })
    doc.addEventListener('pointercancel', endDrag, { signal })

    dialog.addEventListener('dblclick', event => {
      if (!this.options.movable || !dialog.open) return
      const target = event.target instanceof Element ? event.target : null
      if (!target || target.closest(DRAG_INTERACTIVE)) return
      const handle = this.resolveDragHandle()
      if (handle?.contains(target)) this.resetPosition()
    }, { signal })

    dialog.addEventListener('click', event => {
      if (event.defaultPrevented) return
      const action = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-dialog-close]') : null
      if (action?.closest('dialog') === dialog) {
        // This click is the close request. Without this, a `command` on the same button would ask a second time.
        if (action.hasAttribute('commandfor')) event.preventDefault()
        this.requestClose('action', action.getAttribute('data-dialog-close') || action.getAttribute('value') || '')
      } else if (this.openedAsModal && event.target === dialog && this.options.dismissable && this.pointerStartedOutside && this.outside(event)) {
        this.requestClose('backdrop')
      }
      this.pointerStartedOutside = false
    }, { signal })
    dialog.addEventListener('command', event => {
      if (event.defaultPrevented) return
      const command = (event as Event & { command?: string }).command
      const source = (event as Event & { source?: Element | null }).source ?? null
      if (command === 'show-modal' && this.options.onRequestOpen) {
        // The browser would open the dialog whether or not its owner agrees.
        event.preventDefault()
        if (dialog.open) return
        this.opener = source instanceof HTMLElement ? source : undefined
        this.options.onRequestOpen(source)
      } else if ((command === 'close' || command === 'request-close') && this.options.onRequestClose) {
        event.preventDefault()
        this.requestClose('action', source?.getAttribute('data-dialog-close') || source?.getAttribute('value') || '')
      }
    }, { signal })

    dialog.addEventListener('submit', event => {
      const form = event.target
      if (event.defaultPrevented || !(form instanceof HTMLFormElement) || form.closest('dialog') !== dialog) return
      const submitter = event.submitter
      const method = submitter?.getAttribute('formmethod') ?? form.getAttribute('method')
      if (method?.toLowerCase() !== 'dialog') return
      event.preventDefault()
      this.requestClose('action', submitter?.getAttribute('value') ?? '')
    }, { signal })

    dialog.addEventListener('close', () => {
      if (this.pendingCloses) { this.pendingCloses--; return }
      if (dialog.open || !this.wasOpen) return
      const value = dialog.returnValue
      const onClose = this.options.onClose
      const onRequestClose = this.options.open ? this.options.onRequestClose : undefined
      this.finishClose('native', false)
      onRequestClose?.('native', value)
      onClose?.('native', value)
    }, { signal })

    const observer = new MutationObserver(() => {
      this.label()
      this.syncDragHandle()
    })
    observer.observe(dialog, { subtree: true, childList: true, attributes: true, attributeFilter: ['id', 'class'] })

    signal.addEventListener('abort', () => {
      observer.disconnect()
      this.stopDrag()
      this.clearDragHandle()
      this.releaseQueue()
      removeOverlayLayer(doc, this.id)
      releaseOverlayScrollLock(doc, this.id)
      if (dialog.open) dialog.close()
      this.resetPosition()
      this.pendingCloses = 0
      this.wasOpen = false
      this.restoreFocus()
    }, { once: true })
  }

  update(options: DialogOptions) {
    const previousQueue = this.activeQueue
    const nextQueue = options.queue === true
      ? getDialogQueue(this.doc)
      : options.queue && typeof options.queue === 'object'
        ? options.queue
        : undefined
    if (previousQueue && previousQueue !== nextQueue) {
      previousQueue.release(this.id)
    }
    this.activeQueue = nextQueue
    const first = !this.updated
    this.updated = true
    if (options.open) this.unclaimed = false
    this.options = options
    this.label()
    this.syncDragHandle()
    if (first && !options.open && this.dialog.open && options.onRequestOpen) {
      // A command button opened the server-rendered dialog before this controller existed.
      this.wasOpen = true
      this.unclaimed = true
      options.onRequestOpen(null)
      return
    }
    if (options.open && !this.dialog.open && this.dialog.isConnected) {
      // A native close removes `open` before its queued `close` event. Let the
      // event report the original return value before the owner can reopen.
      if (this.wasOpen) return
      if (nextQueue) {
        const activeNow = nextQueue.enqueue({
          id: this.id,
          priority: options.queuePriority,
          label: options.label,
          activate: () => {
            if (this.options.open && !this.dialog.open && this.dialog.isConnected && !this.signal?.aborted) {
              this.openNow()
            }
          },
        })
        if (activeNow && !this.dialog.open) this.openNow()
      } else {
        this.openNow()
      }
    } else if (!options.open && this.dialog.open) {
      this.pendingCloses++
      this.dialog.close(this.returnValue ?? this.dialog.returnValue)
      this.finishClose(this.reason)
    } else if (!options.open && nextQueue) {
      nextQueue.release(this.id)
    } else if (options.open && this.dialog.open) {
      this.wasOpen = true
      // An owner update that keeps the dialog open rejects the pending request.
      this.reason = 'programmatic'
      this.returnValue = undefined
    }
  }

  requestClose(reason: DialogCloseReason = 'action', returnValue = '') {
    if (!this.dialog.open) return
    this.reason = reason
    this.returnValue = returnValue
    this.options.onRequestClose?.(reason, returnValue)
    // Its owner already counts it as closed and has no change to apply.
    if (this.unclaimed && this.dialog.open) this.update(this.options)
  }

  resetPosition() {
    this.offsetX = 0
    this.offsetY = 0
    this.dialog.style.removeProperty('--dialog-x')
    this.dialog.style.removeProperty('--dialog-y')
  }

  get position(): { x: number; y: number } {
    return { x: this.offsetX, y: this.offsetY }
  }

  private openNow() {
    const options = this.options
    const doc = this.doc
    const active = doc.activeElement
    // Safari does not focus a clicked button, so fall back to the button that sent the command.
    this.previousFocus = active instanceof HTMLElement && active !== doc.body ? active : this.opener
    this.opener = undefined
    this.dialog.returnValue = ''
    this.reason = 'programmatic'
    this.returnValue = undefined
    this.openedAsModal = this.isModal
    if (this.openedAsModal) {
      this.dialog.showModal()
      acquireOverlayScrollLock(doc, this.id)
    } else {
      if (typeof this.dialog.show === 'function') this.dialog.show()
      else this.dialog.open = true
    }
    this.wasOpen = true
    pushOverlayLayer(doc, { id: this.id, element: this.dialog, close: () => this.requestClose('escape') })
    this.syncDragHandle()
    const focus = typeof options.initialFocus === 'function'
      ? options.initialFocus()
      : options.initialFocus
        ? this.dialog.querySelector<HTMLElement>(options.initialFocus)
        : undefined
    if (focus && this.dialog.contains(focus)) focus.focus({ preventScroll: true })
  }

  private finishClose(reason: DialogCloseReason, notify = true) {
    if (!this.wasOpen) return
    this.wasOpen = false
    this.unclaimed = false
    const value = this.dialog.returnValue
    this.reason = 'programmatic'
    this.returnValue = undefined
    this.stopDrag()
    this.resetPosition()
    removeOverlayLayer(this.doc, this.id)
    releaseOverlayScrollLock(this.doc, this.id)
    this.restoreFocus()
    this.releaseQueue()
    if (notify) this.options.onClose?.(reason, value)
  }

  private releaseQueue() {
    if (this.activeQueue) this.activeQueue.release(this.id)
  }

  private restoreFocus() {
    const target = this.previousFocus
    this.previousFocus = undefined
    const doc = this.doc
    if (this.options.restoreFocus !== false && target?.isConnected
      && (doc.activeElement === doc.body || this.dialog.contains(doc.activeElement))) {
      target.focus({ preventScroll: true })
    }
  }

  private setOffset(x: number, y: number) {
    const view = this.doc.defaultView
    let nextX = Math.round(x)
    let nextY = Math.round(y)
    if (view && view.innerWidth > 0 && view.innerHeight > 0) {
      const limitX = Math.max(0, Math.floor(view.innerWidth * 0.75))
      const limitY = Math.max(0, Math.floor(view.innerHeight * 0.75))
      nextX = Math.max(-limitX, Math.min(limitX, nextX))
      nextY = Math.max(-limitY, Math.min(limitY, nextY))
    }
    this.offsetX = nextX
    this.offsetY = nextY
    this.dialog.style.setProperty('--dialog-x', `${nextX}px`)
    this.dialog.style.setProperty('--dialog-y', `${nextY}px`)
  }

  private stopDrag() {
    if (!this.dragging) return
    if (this.dragHandle && this.dragPointerId !== undefined) {
      try { this.dragHandle.releasePointerCapture?.(this.dragPointerId) } catch { /* ignore */ }
    }
    this.dragging = false
    this.dragPointerId = undefined
    delete this.dialog.dataset.dragging
  }

  private resolveDragHandle(): HTMLElement | undefined {
    const explicit = this.dialog.querySelector<HTMLElement>('[data-dialog-drag-handle]')
    if (explicit?.closest('dialog') === this.dialog) return explicit
    const selector = this.options.headingSelector
    if (!selector) return undefined
    return [...this.dialog.querySelectorAll<HTMLElement>(selector)]
      .find(node => node.closest('dialog') === this.dialog)
  }

  private syncDragHandle() {
    if (!this.options.movable) {
      this.clearDragHandle()
      return
    }
    const handle = this.resolveDragHandle()
    if (handle === this.dragHandle) return
    this.clearDragHandle()
    if (!handle) return
    this.dragHandle = handle
    handle.dataset.dialogDragHandle = ''
    if (!handle.hasAttribute('tabindex')) {
      handle.setAttribute('tabindex', '0')
      this.dragHandleAddedTabIndex = true
    }
    handle.setAttribute('aria-roledescription', 'movable handle')
  }

  private clearDragHandle() {
    const handle = this.dragHandle
    if (!handle) return
    this.dragHandle = undefined
    if (this.dragHandleAddedTabIndex) {
      handle.removeAttribute('tabindex')
      this.dragHandleAddedTabIndex = false
    }
    handle.removeAttribute('aria-roledescription')
  }

  private outside(event: MouseEvent) {
    const rect = this.dialog.getBoundingClientRect()
    return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom
  }

  private label() {
    const options = this.options
    const resolve = (selector: string | undefined, suffix: string) => {
      const node = selector ? [...this.dialog.querySelectorAll<HTMLElement>(selector)].find(node => node.closest('dialog') === this.dialog) : undefined
      if (!node) return undefined
      if (!node.id) node.id = `${this.id}-${suffix}`
      return node.id
    }
    const attributes = {
      'aria-label': options.label,
      'aria-labelledby': options.labelledBy ?? (options.label ? undefined : resolve(options.headingSelector, 'heading')),
      'aria-describedby': options.describedBy ?? resolve(options.bodySelector, 'body'),
    }
    for (const [name, value] of Object.entries(attributes)) {
      if (value) this.dialog.setAttribute(name, value)
      else this.dialog.removeAttribute(name)
    }
    if (this.isModal) {
      this.dialog.setAttribute('aria-modal', 'true')
      this.dialog.removeAttribute('data-non-modal')
    } else {
      this.dialog.setAttribute('aria-modal', 'false')
      this.dialog.setAttribute('data-non-modal', '')
    }
    this.dialog.toggleAttribute('data-movable', Boolean(options.movable))
  }
}
