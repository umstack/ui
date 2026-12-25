import { DialogMover } from './dialog-move.js'
import { getDialogQueue, type OverlayPriority, type OverlayQueue } from './overlay-queue.js'
import { hasOpenAutoPopover, isEscapeRequest, topLayerIn } from './overlay-stack.js'

export type DialogCloseReason = 'escape' | 'backdrop' | 'action' | 'native' | 'programmatic'
export interface DialogCloseDetails {
  reason: DialogCloseReason
  returnValue: string
}
export interface DialogOptions {
  open: boolean
  /** `false` leaves the page usable: no backdrop, no scroll lock, and Tab can leave the dialog. Defaults to true. */
  modal?: boolean
  /** Wait until no other dialog of the queue is open. `true` uses one queue for the document. */
  queue?: boolean | OverlayQueue
  queuePriority?: OverlayPriority
  /**
   * Let people move the dialog by its header or `[data-dialog-drag-handle]`, and with the arrow keys and clicks
   * of a `[data-dialog-move]` button. Has no effect on phones.
   */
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

let nextDialogKey = 0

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

/** Native modal lifecycle shared by dialog renderers; the owner controls the open state. */
export class DialogController {
  private options: DialogOptions = { open: false }
  private wasOpen = false
  private previousFocus: HTMLElement | undefined
  private opener: HTMLElement | undefined
  private updated = false
  /** Opened by a command button before scripts ran, and not yet accepted by the owner. */
  private unclaimed = false
  private pendingCloses = 0
  private reason: DialogCloseReason = 'programmatic'
  private returnValue: string | undefined
  private pointerStartedOutside = false
  private openedAsModal = true
  private queue: OverlayQueue | undefined
  /** Renderers may repeat an `id`, for example in two React roots. */
  private readonly queueKey: string
  private readonly mover: DialogMover

  constructor(readonly dialog: HTMLDialogElement, private id: string) {
    this.queueKey = `${id}-${++nextDialogKey}`
    this.mover = new DialogMover(dialog, () => this.own(this.options.headingSelector))
  }

  connect(signal: AbortSignal) {
    const dialog = this.dialog
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Tab' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || !this.openedAsModal
        || !dialog.open || !(event.target instanceof Element) || event.target.closest('dialog') !== dialog) return
      const stops = dialogTabStops(dialog)
      const first = stops[0]
      const last = stops.at(-1)
      const active = document.activeElement
      const atBoundary = event.shiftKey ? active === first : active === last
      if (!first || atBoundary || active === dialog) {
        event.preventDefault()
        ;(event.shiftKey ? last ?? dialog : first ?? dialog).focus({ preventScroll: true })
      }
    }, { signal })
    // The browser sends no close request to a dialog that does not block the page.
    dialog.addEventListener('keydown', event => {
      if (this.openedAsModal || !dialog.open || !isEscapeRequest(event) || this.options.keyboardDismissDisabled
        || !(event.target instanceof Element) || event.target.closest('dialog') !== dialog
        || topLayerIn(dialog.ownerDocument, dialog) || hasOpenAutoPopover(dialog)) return
      event.preventDefault()
      this.requestClose('escape')
    }, { signal })
    dialog.addEventListener('cancel', event => {
      // A file field inside sends its own `cancel`, which bubbles.
      if (event.defaultPrevented || event.target !== dialog) return
      event.preventDefault()
      const layer = topLayerIn(dialog.ownerDocument, dialog)
      if (layer) layer.close()
      else if (!this.options.keyboardDismissDisabled) this.requestClose('escape')
    }, { signal })
    dialog.addEventListener('pointerdown', event => { this.pointerStartedOutside = this.openedAsModal && event.target === dialog && this.outside(event) }, { signal })
    dialog.addEventListener('click', event => {
      if (event.defaultPrevented) return
      const action = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-dialog-close]') : null
      if (action?.closest('dialog') === dialog) {
        // This click is the close request. Without this, a `command` on the same button would ask a second time.
        if (action.hasAttribute('commandfor')) event.preventDefault()
        this.requestClose('action', action.getAttribute('data-dialog-close') || action.getAttribute('value') || '')
      } else if (event.target === dialog && this.options.dismissable && this.pointerStartedOutside && this.outside(event)) {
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

    this.mover.connect(signal)
    const observer = new MutationObserver(() => {
      this.label()
      this.mover.update(Boolean(this.options.movable))
    })
    observer.observe(dialog, { subtree: true, childList: true, attributes: true, attributeFilter: ['id', 'class'] })
    signal.addEventListener('abort', () => {
      observer.disconnect()
      if (dialog.open) dialog.close()
      this.pendingCloses = 0
      this.wasOpen = false
      this.restoreFocus()
      this.leaveQueue()
    }, { once: true })
  }

  update(options: DialogOptions) {
    const first = !this.updated
    this.updated = true
    if (options.open) this.unclaimed = false
    this.options = options
    this.label()
    this.mover.update(Boolean(options.movable))
    if (this.dialog.open && !this.wasOpen && options.queue) {
      // A command button opened the dialog before this controller existed. It must wait for its turn like the others.
      this.closeNatively()
      if (first && !options.open) { options.onRequestOpen?.(null); return }
    }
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
      this.enter()
    } else if (!options.open && this.dialog.open) {
      this.closeNatively(this.returnValue ?? this.dialog.returnValue)
      this.finishClose(this.reason)
    } else if (!options.open) {
      this.leaveQueue()
    } else if (this.dialog.open) {
      this.wasOpen = true
      // An owner update that keeps the dialog open rejects the pending request.
      this.reason = 'programmatic'
      this.returnValue = undefined
      if (this.openedAsModal !== (options.modal !== false)) this.changeMode()
    }
  }

  requestClose(reason: DialogCloseReason = 'action', returnValue = '') {
    if (!this.dialog.open) {
      // It still waits for its turn: the owner decides whether to give that up.
      if (this.options.open && this.queue?.has(this.queueKey)) this.options.onRequestClose?.(reason, returnValue)
      return
    }
    this.reason = reason
    this.returnValue = returnValue
    this.options.onRequestClose?.(reason, returnValue)
    // Its owner already counts it as closed and has no change to apply.
    if (this.unclaimed && this.dialog.open) this.update(this.options)
  }

  /** How far the person moved the dialog, in pixels. */
  get position(): { x: number; y: number } { return this.mover.position }

  resetPosition() { this.mover.reset() }

  /** Open now, or when the queue lets the dialog in. */
  private enter() {
    const { queue: requested, queuePriority: priority, label } = this.options
    const queue = requested === true ? getDialogQueue(this.dialog.ownerDocument) : requested || undefined
    if (queue !== this.queue) this.leaveQueue()
    this.queue = queue
    if (!queue) { this.open(); return }
    queue.enqueue({
      id: this.queueKey,
      priority,
      label,
      activate: () => {
        if (this.options.open && !this.dialog.open && !this.wasOpen && this.dialog.isConnected) this.open()
        else this.leaveQueue()
      },
    })
  }

  private leaveQueue() {
    const { queue } = this
    this.queue = undefined
    queue?.release(this.queueKey)
  }

  private open() {
    const { options } = this
    const active = document.activeElement
    // Safari does not focus a clicked button, so fall back to the button that sent the command.
    this.previousFocus = active instanceof HTMLElement && active !== document.body ? active : this.opener
    this.opener = undefined
    this.dialog.returnValue = ''
    this.reason = 'programmatic'
    this.returnValue = undefined
    this.show()
    this.wasOpen = true
    const focus = typeof options.initialFocus === 'function' ? options.initialFocus() : options.initialFocus ? this.dialog.querySelector<HTMLElement>(options.initialFocus) : undefined
    if (focus && this.dialog.contains(focus)) focus.focus({ preventScroll: true })
  }

  private show() {
    this.openedAsModal = this.options.modal !== false
    if (this.openedAsModal) this.dialog.showModal()
    else this.dialog.show()
  }

  /** The browser cannot change an open dialog between modal and non-modal. */
  private changeMode() {
    const active = document.activeElement
    this.closeNatively()
    this.show()
    if (active instanceof HTMLElement && this.dialog.contains(active)) active.focus({ preventScroll: true })
  }

  /** Close without a report: the `close` event of this call is not a request from the browser. */
  private closeNatively(returnValue?: string) {
    this.pendingCloses++
    this.dialog.close(returnValue)
  }

  private finishClose(reason: DialogCloseReason, notify = true) {
    if (!this.wasOpen) return
    this.wasOpen = false
    this.unclaimed = false
    const value = this.dialog.returnValue
    this.reason = 'programmatic'
    this.returnValue = undefined
    this.mover.reset()
    this.restoreFocus()
    this.leaveQueue()
    if (notify) this.options.onClose?.(reason, value)
  }

  private restoreFocus() {
    const target = this.previousFocus
    this.previousFocus = undefined
    if (this.options.restoreFocus !== false && target?.isConnected && (document.activeElement === document.body || this.dialog.contains(document.activeElement))) target.focus({ preventScroll: true })
  }

  private outside(event: MouseEvent) {
    const rect = this.dialog.getBoundingClientRect()
    return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom
  }

  /** The first match that does not belong to a dialog inside this one. */
  private own(selector: string | undefined) {
    return selector ? [...this.dialog.querySelectorAll<HTMLElement>(selector)].find(node => node.closest('dialog') === this.dialog) : undefined
  }

  private label() {
    const options = this.options
    const resolve = (selector: string | undefined, suffix: string) => {
      const node = this.own(selector)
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
    this.dialog.setAttribute('aria-modal', String(options.modal !== false))
    this.dialog.toggleAttribute('data-non-modal', options.modal === false)
  }
}
