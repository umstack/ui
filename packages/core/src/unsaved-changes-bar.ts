export interface UnsavedChangesBarOptions {
  /** Shows the bar when true. */
  dirty: boolean
  saving?: boolean
  disabled?: boolean
  error?: string
  placement?: 'bottom' | 'top' | 'inline'
  label?: string
  message?: string
  saveLabel?: string
  savingLabel?: string
  discardLabel?: string
  hideDiscard?: boolean
  disableAnimation?: boolean
  onSave?: () => void | Promise<void>
  onDiscard?: () => void
}

/**
 * Framework-free controller for a "You have unsaved changes" floating/sticky bar (item 592).
 */
export class UnsavedChangesBarController {
  private events: AbortController | undefined
  private pending = false
  private wasDirty = false

  private messageEl!: HTMLSpanElement
  private errorEl!: HTMLSpanElement
  private discardBtn!: HTMLButtonElement
  private saveBtn!: HTMLButtonElement
  private statusEl!: HTMLSpanElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => UnsavedChangesBarOptions,
  ) {}

  private get doc(): Document { return this.root.ownerDocument }

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()

    this.discardBtn.addEventListener('click', () => {
      if (this.isBusy()) return
      this.readOptions().onDiscard?.()
    }, { signal })

    this.saveBtn.addEventListener('click', () => {
      void this.handleSave()
    }, { signal })

    this.sync()
  }

  disconnect() {
    this.events?.abort()
    this.events = undefined
    this.pending = false
    this.wasDirty = false
  }

  sync() {
    if (!this.messageEl) return
    const opts = this.readOptions()
    const dirty = Boolean(opts.dirty)
    const busy = Boolean(opts.saving || this.pending)
    const disabled = Boolean(opts.disabled || busy)

    this.root.setAttribute('role', 'region')
    this.root.setAttribute('aria-label', opts.label || 'Unsaved changes')
    this.root.dataset.placement = opts.placement ?? 'bottom'
    if (busy) this.root.dataset.saving = 'true'
    else delete this.root.dataset.saving
    if (opts.disableAnimation) this.root.setAttribute('data-disable-animation', '')
    else this.root.removeAttribute('data-disable-animation')
    this.root.hidden = !dirty

    const message = opts.message || 'You have unsaved changes'
    this.messageEl.textContent = message

    if (opts.error) {
      this.errorEl.textContent = opts.error
      this.errorEl.hidden = false
    } else {
      this.errorEl.textContent = ''
      this.errorEl.hidden = true
    }

    this.discardBtn.hidden = Boolean(opts.hideDiscard)
    this.discardBtn.textContent = opts.discardLabel || 'Discard'
    this.discardBtn.disabled = disabled

    const saveText = busy ? (opts.savingLabel || 'Saving…') : (opts.saveLabel || 'Save changes')
    this.saveBtn.textContent = saveText
    this.saveBtn.disabled = disabled
    this.saveBtn.setAttribute('aria-busy', String(busy))

    if (dirty && !this.wasDirty) {
      this.statusEl.textContent = message
    } else if (dirty && busy) {
      this.statusEl.textContent = opts.savingLabel || 'Saving…'
    } else if (!dirty) {
      this.statusEl.textContent = ''
    }
    this.wasDirty = dirty
  }

  private isBusy(): boolean {
    const opts = this.readOptions()
    return Boolean(this.pending || opts.saving || opts.disabled)
  }

  private async handleSave() {
    if (this.isBusy()) return
    const opts = this.readOptions()
    try {
      const result = opts.onSave?.()
      if (result && typeof (result as Promise<void>).then === 'function') {
        this.pending = true
        this.sync()
        await result
      }
    } catch {
      // Owner handles error display via `error` prop.
    } finally {
      if (this.events && !this.events.signal.aborted) {
        this.pending = false
        this.sync()
      }
    }
  }

  private build() {
    const doc = this.doc
    const indicator = doc.createElement('span')
    indicator.className = 'unsaved-changes-indicator'
    indicator.setAttribute('aria-hidden', 'true')

    const textWrap = doc.createElement('div')
    textWrap.className = 'unsaved-changes-text'

    this.messageEl = doc.createElement('span')
    this.messageEl.className = 'unsaved-changes-message'

    this.errorEl = doc.createElement('span')
    this.errorEl.className = 'unsaved-changes-error'
    this.errorEl.setAttribute('role', 'alert')
    this.errorEl.hidden = true

    textWrap.append(this.messageEl, this.errorEl)

    const actions = doc.createElement('div')
    actions.className = 'unsaved-changes-actions'

    this.discardBtn = doc.createElement('button')
    this.discardBtn.type = 'button'
    this.discardBtn.className = 'unsaved-changes-discard'

    this.saveBtn = doc.createElement('button')
    this.saveBtn.type = 'button'
    this.saveBtn.className = 'unsaved-changes-save'

    actions.append(this.discardBtn, this.saveBtn)

    this.statusEl = doc.createElement('span')
    this.statusEl.className = 'unsaved-changes-status'
    this.statusEl.setAttribute('role', 'status')

    this.root.replaceChildren(indicator, textWrap, actions, this.statusEl)
  }
}
