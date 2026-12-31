import { DialogController, moveIcon } from '@umstack/core'
import type { DialogCloseReason, OverlayPriority, OverlayQueue } from '@umstack/core'
import { createStrokeIcon, createXIcon } from '../icons.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

let nextDialog = 0
export class UmDialogBase extends HTMLElement {
  static observedAttributes = ['open', 'dialog-id', 'size', 'radius', 'placement', 'shadow', 'backdrop', 'scroll-behavior', 'dismissable', 'keyboard-dismiss', 'no-dismiss', 'no-keyboard-dismiss', 'hide-close-button', 'disable-animation', 'aria-label', 'aria-labelledby', 'aria-describedby', 'initial-focus', 'non-modal', 'movable', 'move-label', 'full-screen-on-mobile', 'queue', 'queue-priority']
  protected get kind(): 'modal' | 'drawer' | 'alert-dialog' { return 'modal' }
  private dialogId = `um-dialog-${++nextDialog}`
  private dialog: HTMLDialogElement | undefined
  private closeButton: HTMLButtonElement | undefined
  private moveButton: HTMLButtonElement | undefined
  private controller: DialogController | undefined
  private events: AbortController | undefined
  private customQueue: OverlayQueue | undefined
  /** Id of the inner `<dialog>`, the target of `commandfor` buttons. Set it with `dialog-id`. */
  get dialogElementId() { return this.getAttribute('dialog-id') || this.dialogId }
  get headingId() { return `${this.dialogId}-heading` }
  get headerId() { return this.headingId }
  get bodyId() { return `${this.dialogId}-body` }
  get open() { return this.hasAttribute('open') }
  set open(value: boolean) { this.toggleAttribute('open', value) }
  get queue(): boolean | OverlayQueue { return this.customQueue ?? this.hasAttribute('queue') }
  set queue(value: boolean | OverlayQueue) {
    if (typeof value === 'boolean') {
      this.customQueue = undefined
      this.toggleAttribute('queue', value)
    } else {
      this.customQueue = value
      if (this.isConnected && this.dialog) this.patch()
    }
  }
  showModal() { this.open = true }
  close(returnValue = '') {
    if (this.dialog) this.dialog.returnValue = returnValue
    this.open = false
  }
  requestClose() { this.controller?.requestClose('action') }

  connectedCallback() {
    if (!this.dialog) this.build()
    this.adoptChildren()
    this.events?.abort()
    this.events = new AbortController()
    this.controller!.connect(this.events.signal)
    const observer = new MutationObserver(() => this.adoptChildren())
    observer.observe(this, { childList: true })
    const unsubI18n = observeElementI18n(this, () => this.patch())
    this.events.signal.addEventListener('abort', () => { observer.disconnect(); unsubI18n() }, { once: true })
    this.patch()
  }
  disconnectedCallback() { this.events?.abort() }
  connectedMoveCallback() {
    // A state-preserving move must leave the native dialog and its opener in place.
  }
  attributeChangedCallback(_name: string, old: string | null, value: string | null) { if (old !== value && this.isConnected && this.dialog) this.patch() }
  private build() {
    this.dialog = document.createElement('dialog')
    this.dialog.id = this.dialogElementId
    this.dialog.className = this.kind
    this.dialog.setAttribute('role', this.kind === 'alert-dialog' ? 'alertdialog' : 'dialog')
    if (this.kind !== 'alert-dialog') {
      this.closeButton = document.createElement('button')
      this.closeButton.type = 'button'
      this.closeButton.className = this.kind === 'drawer' ? 'drawer-close' : 'modal-close-btn'
      this.closeButton.setAttribute('aria-label', 'Close')
      this.closeButton.setAttribute('data-dialog-close', '')
      this.closeButton.append(createXIcon())
      this.dialog.append(this.closeButton)
    }
    this.controller = new DialogController(this.dialog, this.dialogId)
    this.append(this.dialog)
  }
  private adoptChildren() {
    for (const node of [...this.childNodes]) if (node !== this.dialog) this.dialog!.append(node)
    if (this.events && !this.events.signal.aborted) this.patch()
  }
  private patchMoveButton() {
    if (!this.hasAttribute('movable')) {
      this.moveButton?.remove()
      return
    }
    const button = this.moveButton ??= document.createElement('button')
    if (!button.firstChild) {
      button.type = 'button'
      button.className = 'modal-move-btn'
      button.setAttribute('data-dialog-move', '')
      button.append(createStrokeIcon(moveIcon))
    }
    button.title = this.getAttribute('move-label') || 'Move window'
    button.setAttribute('aria-label', button.title)
    if (!button.parentNode) this.closeButton!.after(button)
  }
  private patch() {
    const dialog = this.dialog!
    const targetId = this.dialogElementId
    if (dialog.id !== targetId) dialog.id = targetId
    const alert = this.kind === 'alert-dialog'
    const dismissable = !this.hasAttribute('no-dismiss') && (alert ? this.hasAttribute('dismissable') : true)
    const keyboardDismissDisabled = this.hasAttribute('no-keyboard-dismiss') || (alert ? !this.hasAttribute('keyboard-dismiss') : this.kind === 'drawer' && !dismissable)
    const defaults: Record<string, string> = this.kind === 'drawer' ? { placement: 'right', size: 'md' }
      : alert ? { size: 'sm', placement: 'center', backdrop: 'opaque' }
      : { size: 'md', radius: 'lg', placement: 'auto', shadow: 'lg', backdrop: 'opaque', 'scroll-behavior': 'normal' }
    for (const [name, fallback] of Object.entries(defaults)) dialog.setAttribute(`data-${name}`, this.getAttribute(name) || fallback)
    dialog.toggleAttribute('data-disable-animation', this.hasAttribute('disable-animation'))
    dialog.toggleAttribute('data-dismissable', dismissable)
    dialog.toggleAttribute('data-fullscreen-mobile', this.hasAttribute('full-screen-on-mobile'))
    const i18n = getElementI18n(this)
    if (i18n.hasProvider) dialog.setAttribute('dir', i18n.direction)
    else dialog.removeAttribute('dir')
    if (this.closeButton) {
      this.closeButton.setAttribute('aria-label', i18n.t('dialog.close', 'Close'))
      this.closeButton.hidden = this.hasAttribute('hide-close-button')
      if (this.closeButton.hidden) dialog.removeAttribute('data-has-close-button')
      else dialog.dataset.hasCloseButton = 'true'
    }
    if (this.kind === 'modal') this.patchMoveButton()
    const priority = this.getAttribute('queue-priority')
    const queuePriority: OverlayPriority | undefined = priority === 'high' || priority === 'immediate' ? priority : undefined
    this.controller!.update({
      open: this.open,
      modal: !this.hasAttribute('non-modal'),
      movable: this.hasAttribute('movable'),
      queue: this.customQueue ?? (this.hasAttribute('queue') ? true : undefined),
      queuePriority,
      dismissable, keyboardDismissDisabled,
      headingSelector: alert ? '.alert-dialog-heading' : `.${this.kind}-header`, bodySelector: `.${this.kind}-body`,
      label: this.getAttribute('aria-label') ?? undefined, labelledBy: this.getAttribute('aria-labelledby') ?? undefined,
      describedBy: this.getAttribute('aria-describedby') ?? undefined, initialFocus: this.getAttribute('initial-focus') ?? undefined,
      onRequestOpen: (source) => {
        const accepted = this.dispatchEvent(new CustomEvent('um-open-change', { detail: { open: true, source }, bubbles: true, composed: true, cancelable: true }))
        if (accepted) this.open = true
      },
      onRequestClose: (reason, returnValue) => {
        const accepted = this.dispatchEvent(new CustomEvent('um-open-change', { detail: { open: false, reason, returnValue }, bubbles: true, composed: true, cancelable: true }))
        if (accepted) this.open = false
        else this.patch()
      },
      onClose: (reason: DialogCloseReason, returnValue: string) => this.dispatchEvent(new CustomEvent('um-close', { detail: { reason, returnValue }, bubbles: true, composed: true })),
    })
  }
}
