import { observeInteractOutside } from './interact-outside.js'
import { isTopOverlayLayer, pushOverlayLayer, removeOverlayLayer } from './overlay-queue.js'
import type { PopoverPlacement, SemanticColor } from './types.js'

export interface ConfirmPopoverOptions {
  open?: boolean
  defaultOpen?: boolean
  title?: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  color?: SemanticColor
  placement?: PopoverPlacement
  showArrow?: boolean
  loading?: boolean
  disabled?: boolean
  disableAnimation?: boolean
  onOpenChange?: (open: boolean) => void
  onConfirm?: () => void | Promise<void>
  onCancel?: () => void
}

let nextConfirmPopoverId = 0

function setBoolAttr(el: Element, name: string, present: boolean) {
  if (present) el.setAttribute(name, '')
  else el.removeAttribute(name)
}

function showNativePopover(el: HTMLElement) {
  const anyEl = el as HTMLElement & { showPopover?: () => void }
  el.hidden = false
  el.dataset.open = 'true'
  if (typeof anyEl.showPopover === 'function') {
    if (!el.hasAttribute('popover')) el.setAttribute('popover', 'manual')
    try { anyEl.showPopover() } catch { /* already open */ }
  }
}

function hideNativePopover(el: HTMLElement) {
  const anyEl = el as HTMLElement & { hidePopover?: () => void }
  if (typeof anyEl.hidePopover === 'function') {
    try { anyEl.hidePopover() } catch { /* already closed */ }
  }
  el.hidden = true
  delete el.dataset.open
}

/**
 * Framework-free controller for a small "Are you sure?" confirmation bubble anchored
 * next to its trigger button (item 594). Reuses native Popover + shared overlay stack.
 */
export class ConfirmPopoverController {
  private readonly id = `um-confirm-popover-${++nextConfirmPopoverId}`
  private readonly anchorName = `--confirm-anchor-${nextConfirmPopoverId}`
  private internalOpen = false
  private initialized = false
  private pending = false
  private wasOpen = false
  private previousFocus: HTMLElement | undefined
  private events: AbortController | undefined
  private stopOutside: (() => void) | undefined

  private panel!: HTMLDivElement
  private arrow!: HTMLSpanElement
  private titleEl!: HTMLParagraphElement
  private descEl!: HTMLParagraphElement
  private cancelBtn!: HTMLButtonElement
  private confirmBtn!: HTMLButtonElement
  private statusEl!: HTMLSpanElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => ConfirmPopoverOptions,
  ) {}

  private get doc(): Document { return this.root.ownerDocument }

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()

    this.root.addEventListener('click', event => {
      const target = event.target instanceof Element ? event.target : null
      if (!target || this.panel.contains(target)) return
      const triggerWrap = this.root.querySelector<HTMLElement>('.confirm-popover-trigger')
      if (triggerWrap && !triggerWrap.contains(target)) return
      const opts = this.readOptions()
      if (opts.disabled) return
      event.preventDefault()
      this.setOpen(!this.isOpen(opts))
    }, { signal })

    this.cancelBtn.addEventListener('click', () => {
      if (this.isBusy()) return
      this.readOptions().onCancel?.()
      this.setOpen(false)
    }, { signal })

    this.confirmBtn.addEventListener('click', () => {
      void this.handleConfirm()
    }, { signal })

    this.doc.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented || !this.wasOpen) return
      if (!isTopOverlayLayer(this.doc, this.id)) return
      event.preventDefault()
      event.stopPropagation()
      if (this.isBusy()) return
      this.readOptions().onCancel?.()
      this.setOpen(false)
    }, { signal })

    this.sync()
  }

  disconnect() {
    this.stopOutside?.()
    this.stopOutside = undefined
    this.events?.abort()
    this.events = undefined
    removeOverlayLayer(this.doc, this.id)
    if (this.wasOpen) {
      this.wasOpen = false
      if (this.panel) hideNativePopover(this.panel)
      this.restoreFocus()
    }
    this.pending = false
  }

  sync() {
    if (!this.panel) return
    const opts = this.readOptions()
    if (!this.initialized) {
      this.internalOpen = Boolean(opts.defaultOpen)
      this.initialized = true
    }
    const open = this.isOpen(opts)
    const busy = Boolean(opts.loading || this.pending)

    const triggerWrap = this.root.querySelector<HTMLElement>('.confirm-popover-trigger')
    if (triggerWrap) {
      triggerWrap.style.setProperty('anchor-name', this.anchorName)
      const interactive = triggerWrap.querySelector<HTMLElement>('button, [role="button"], a[href]') ?? triggerWrap
      interactive.setAttribute('aria-haspopup', 'dialog')
      interactive.setAttribute('aria-expanded', String(open))
      interactive.setAttribute('aria-controls', this.id)
    }

    this.panel.style.setProperty('position-anchor', this.anchorName)
    this.panel.dataset.placement = opts.placement ?? 'top'
    this.panel.dataset.color = opts.color ?? 'danger'
    setBoolAttr(this.panel, 'data-disable-animation', Boolean(opts.disableAnimation))
    this.arrow.hidden = opts.showArrow === false

    const title = opts.title ?? 'Are you sure?'
    this.titleEl.textContent = title
    if (opts.description) {
      this.descEl.textContent = opts.description
      this.descEl.hidden = false
      this.panel.setAttribute('aria-describedby', `${this.id}-desc`)
    } else {
      this.descEl.textContent = ''
      this.descEl.hidden = true
      this.panel.removeAttribute('aria-describedby')
    }

    this.cancelBtn.textContent = opts.cancelLabel ?? 'Cancel'
    this.cancelBtn.disabled = busy
    this.confirmBtn.textContent = opts.confirmLabel ?? 'Confirm'
    this.confirmBtn.dataset.color = opts.color ?? 'danger'
    this.confirmBtn.disabled = busy
    this.confirmBtn.setAttribute('aria-busy', String(busy))

    if (open && !this.wasOpen) {
      this.openPanel()
    } else if (!open && this.wasOpen) {
      this.closePanel()
    }
  }

  private isOpen(opts: ConfirmPopoverOptions): boolean {
    return opts.open !== undefined ? Boolean(opts.open) : this.internalOpen
  }

  private isBusy(): boolean {
    return Boolean(this.pending || this.readOptions().loading)
  }

  private setOpen(next: boolean) {
    const opts = this.readOptions()
    if (opts.open === undefined) this.internalOpen = next
    opts.onOpenChange?.(next)
    this.sync()
  }

  private async handleConfirm() {
    if (this.isBusy()) return
    const opts = this.readOptions()
    try {
      const result = opts.onConfirm?.()
      if (result && typeof (result as Promise<void>).then === 'function') {
        this.pending = true
        this.sync()
        await result
      }
      if (!this.events || this.events.signal.aborted) return
      this.pending = false
      this.setOpen(false)
    } catch {
      if (!this.events || this.events.signal.aborted) return
      this.pending = false
      this.sync()
    }
  }

  private openPanel() {
    const doc = this.doc
    this.previousFocus = doc.activeElement instanceof HTMLElement ? doc.activeElement : undefined
    this.wasOpen = true
    showNativePopover(this.panel)
    pushOverlayLayer(doc, { id: this.id, element: this.panel, close: () => this.setOpen(false) })
    this.stopOutside?.()
    this.stopOutside = observeInteractOutside(
      () => [this.panel, this.root.querySelector('.confirm-popover-trigger')],
      () => {
        if (!this.isBusy()) {
          this.readOptions().onCancel?.()
          this.setOpen(false)
        }
      },
    )
    this.statusEl.textContent = this.titleEl.textContent ?? ''
    // Focus the safer Cancel action first.
    this.cancelBtn.focus({ preventScroll: true })
  }

  private closePanel() {
    this.wasOpen = false
    this.stopOutside?.()
    this.stopOutside = undefined
    removeOverlayLayer(this.doc, this.id)
    hideNativePopover(this.panel)
    this.statusEl.textContent = ''
    this.restoreFocus()
  }

  private restoreFocus() {
    const target = this.previousFocus
    this.previousFocus = undefined
    if (target?.isConnected && (this.doc.activeElement === this.doc.body || this.panel?.contains(this.doc.activeElement))) {
      target.focus({ preventScroll: true })
    }
  }

  private build() {
    const existing = this.root.querySelector<HTMLDivElement>('.confirm-popover')
    if (existing) existing.remove()
    const doc = this.doc

    this.panel = doc.createElement('div')
    this.panel.id = this.id
    this.panel.className = 'popover confirm-popover'
    if (typeof (this.panel as HTMLElement & { showPopover?: () => void }).showPopover === 'function') {
      this.panel.setAttribute('popover', 'manual')
    }
    this.panel.setAttribute('role', 'alertdialog')
    this.panel.setAttribute('aria-labelledby', `${this.id}-title`)
    this.panel.hidden = true

    this.arrow = doc.createElement('span')
    this.arrow.className = 'popover-arrow'
    this.arrow.setAttribute('aria-hidden', 'true')

    const body = doc.createElement('div')
    body.className = 'confirm-popover-body'

    this.titleEl = doc.createElement('p')
    this.titleEl.id = `${this.id}-title`
    this.titleEl.className = 'confirm-popover-title'

    this.descEl = doc.createElement('p')
    this.descEl.id = `${this.id}-desc`
    this.descEl.className = 'confirm-popover-description'
    this.descEl.hidden = true

    body.append(this.titleEl, this.descEl)

    const actions = doc.createElement('div')
    actions.className = 'confirm-popover-actions'

    this.cancelBtn = doc.createElement('button')
    this.cancelBtn.type = 'button'
    this.cancelBtn.className = 'confirm-popover-cancel'

    this.confirmBtn = doc.createElement('button')
    this.confirmBtn.type = 'button'
    this.confirmBtn.className = 'confirm-popover-confirm'

    actions.append(this.cancelBtn, this.confirmBtn)

    this.statusEl = doc.createElement('span')
    this.statusEl.className = 'confirm-popover-status'
    this.statusEl.setAttribute('role', 'status')

    this.panel.append(this.arrow, body, actions, this.statusEl)
    this.root.append(this.panel)
  }
}
