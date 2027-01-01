import type { I18nContextValue } from './i18n/context.js'
import { englishI18n } from './i18n/labels.js'
import { observeInteractOutside } from './interact-outside.js'
import { createButton, hidePanel, PendingAction, returnFocus, setText, setUnavailable, showPanel } from './overlay-parts.js'
import { pushOverlayLayer } from './overlay-stack.js'
import type { PopoverPlacement, SemanticColor } from './types.js'

export interface ConfirmPopoverOptions {
  open?: boolean
  defaultOpen?: boolean
  title?: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  /** Shown when the promise from `onConfirm` rejects. */
  failedLabel?: string
  color?: SemanticColor
  placement?: PopoverPlacement
  showArrow?: boolean
  loading?: boolean
  disabled?: boolean
  disableAnimation?: boolean
  onOpenChange?: (open: boolean) => void
  /** Return a promise to keep the bubble open and busy until the action is done. */
  onConfirm?: () => void | Promise<void>
  onCancel?: () => void
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

let nextConfirmPopoverId = 0

/** A small "Are you sure?" bubble next to the button that opened it. */
export class ConfirmPopoverController {
  private readonly id = `um-confirm-popover-${++nextConfirmPopoverId}`
  private readonly anchorName = `--confirm-anchor-${nextConfirmPopoverId}`
  private internalOpen = false
  private initialized = false
  private shown = false
  private previousFocus: HTMLElement | undefined
  private events: AbortController | undefined
  private release: (() => void) | undefined
  private readonly action = new PendingAction(() => this.sync())

  private panel!: HTMLDivElement
  private arrow!: HTMLSpanElement
  private titleEl!: HTMLParagraphElement
  private descEl!: HTMLParagraphElement
  private errorEl!: HTMLParagraphElement
  private cancelBtn!: HTMLButtonElement
  private confirmBtn!: HTMLButtonElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => ConfirmPopoverOptions,
  ) {}

  private get doc(): Document { return this.root.ownerDocument }
  private get triggerArea() { return this.root.querySelector<HTMLElement>('.confirm-popover-trigger') }
  private get trigger() {
    const area = this.triggerArea
    return area?.querySelector<HTMLElement>('button, [role="button"], a[href]') ?? area ?? undefined
  }

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()
    this.root.addEventListener('click', event => {
      if (!(event.target instanceof Node) || !this.triggerArea?.contains(event.target)) return
      const options = this.readOptions()
      if (options.disabled) return
      event.preventDefault()
      if (this.isOpen(options)) this.cancel()
      else this.setOpen(true)
    }, { signal })
    this.cancelBtn.addEventListener('click', () => this.cancel(), { signal })
    this.confirmBtn.addEventListener('click', () => {
      if (!this.busy) this.action.start(this.readOptions().onConfirm, () => this.setOpen(false))
    }, { signal })
    // The two buttons are the whole question, so Tab stays with them until it is answered.
    this.panel.addEventListener('keydown', event => {
      if (event.key !== 'Tab' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      const last = event.shiftKey ? this.cancelBtn : this.confirmBtn
      if (this.doc.activeElement !== last) return
      event.preventDefault()
      ;(event.shiftKey ? this.confirmBtn : this.cancelBtn).focus()
    }, { signal })
    this.sync()
  }

  disconnect() {
    this.events?.abort()
    this.events = undefined
    this.action.reset()
    this.closePanel()
  }

  sync() {
    if (!this.events) return
    const options = this.readOptions()
    const { t } = options.i18n ?? englishI18n
    if (!this.initialized) {
      this.internalOpen = Boolean(options.defaultOpen)
      this.initialized = true
    }
    const open = this.isOpen(options)
    if (!open) this.action.reset()
    const { busy, panel, trigger } = this

    this.triggerArea?.style.setProperty('anchor-name', this.anchorName)
    trigger?.setAttribute('aria-haspopup', 'dialog')
    trigger?.setAttribute('aria-expanded', String(open))
    trigger?.setAttribute('aria-controls', this.id)

    panel.dataset.placement = options.placement ?? 'top'
    panel.dataset.color = options.color ?? 'danger'
    panel.toggleAttribute('data-disable-animation', Boolean(options.disableAnimation))
    this.arrow.hidden = options.showArrow === false

    setText(this.titleEl, options.title ?? t('confirmPopover.title', 'Are you sure?'))
    setText(this.descEl, options.description ?? '')
    this.descEl.hidden = !options.description
    if (options.description) panel.setAttribute('aria-describedby', this.descEl.id)
    else panel.removeAttribute('aria-describedby')
    setText(this.errorEl, this.action.failed ? options.failedLabel || t('confirmPopover.failed', 'That did not work. Try again.') : '')
    this.errorEl.hidden = !this.action.failed

    setText(this.cancelBtn, options.cancelLabel ?? t('confirmPopover.cancel', 'Cancel'))
    setUnavailable(this.cancelBtn, busy)
    setText(this.confirmBtn, options.confirmLabel ?? t('confirmPopover.confirm', 'Confirm'))
    this.confirmBtn.dataset.color = options.color ?? 'danger'
    setUnavailable(this.confirmBtn, busy, busy)

    if (open) this.openPanel()
    else this.closePanel()
  }

  private get busy() { return this.action.pending || Boolean(this.readOptions().loading) }
  private isOpen(options: ConfirmPopoverOptions) { return options.open ?? this.internalOpen }

  private setOpen(open: boolean) {
    const options = this.readOptions()
    if (options.open === undefined) this.internalOpen = open
    options.onOpenChange?.(open)
    this.sync()
  }

  private cancel() {
    if (this.busy) return
    this.readOptions().onCancel?.()
    this.setOpen(false)
  }

  private openPanel() {
    if (this.shown) return
    this.shown = true
    const { panel, doc } = this
    this.previousFocus = doc.activeElement instanceof HTMLElement ? doc.activeElement : undefined
    showPanel(panel)
    const popLayer = pushOverlayLayer({ element: panel, close: () => this.cancel() })
    const stopOutside = observeInteractOutside(() => [panel, this.triggerArea], () => this.cancel())
    this.release = () => { popLayer(); stopOutside() }
    // The safe answer.
    this.cancelBtn.focus({ preventScroll: true })
  }

  private closePanel() {
    if (!this.shown) return
    this.shown = false
    this.release?.()
    this.release = undefined
    const { previousFocus, trigger } = this
    this.previousFocus = undefined
    // Safari does not focus a clicked button.
    returnFocus(this.panel, previousFocus === this.doc.body ? undefined : previousFocus, trigger)
    hidePanel(this.panel)
  }

  private build() {
    const { doc } = this
    this.root.querySelector('.confirm-popover')?.remove()
    const panel = this.panel = doc.createElement('div')
    panel.id = this.id
    panel.className = 'popover confirm-popover'
    panel.style.setProperty('position-anchor', this.anchorName)
    panel.setAttribute('role', 'alertdialog')
    panel.setAttribute('aria-labelledby', `${this.id}-title`)
    panel.hidden = true

    this.arrow = doc.createElement('span')
    this.arrow.className = 'popover-arrow'
    this.arrow.setAttribute('aria-hidden', 'true')

    const text = doc.createElement('div')
    text.className = 'confirm-popover-body'
    this.titleEl = doc.createElement('p')
    this.titleEl.id = `${this.id}-title`
    this.titleEl.className = 'confirm-popover-title'
    this.descEl = doc.createElement('p')
    this.descEl.id = `${this.id}-desc`
    this.descEl.className = 'confirm-popover-description'
    this.errorEl = doc.createElement('p')
    this.errorEl.className = 'confirm-popover-error'
    this.errorEl.setAttribute('role', 'alert')
    text.append(this.titleEl, this.descEl, this.errorEl)

    const actions = doc.createElement('div')
    actions.className = 'confirm-popover-actions'
    this.cancelBtn = createButton(doc, 'confirm-popover-cancel')
    this.confirmBtn = createButton(doc, 'confirm-popover-confirm')
    actions.append(this.cancelBtn, this.confirmBtn)

    panel.append(this.arrow, text, actions)
    this.root.append(panel)
  }
}
