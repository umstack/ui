import { Announcer } from './announcer.js'
import type { I18nContextValue } from './i18n/context.js'
import { englishI18n } from './i18n/labels.js'
import { createButton, FocusOrigin, PendingAction, returnFocus, setText, setUnavailable } from './overlay-parts.js'

export interface UnsavedChangesBarOptions {
  /** Shows the bar when true. */
  dirty: boolean
  saving?: boolean
  disabled?: boolean
  /** Why the last save failed. Replaces `failedLabel`. */
  error?: string
  placement?: 'bottom' | 'top' | 'inline'
  label?: string
  message?: string
  saveLabel?: string
  savingLabel?: string
  /** Spoken after a save from this bar, when the bar disappears. */
  savedLabel?: string
  /** Shown when the promise from `onSave` rejects. */
  failedLabel?: string
  discardLabel?: string
  hideDiscard?: boolean
  disableAnimation?: boolean
  /** Return a promise to keep the bar busy until the changes are saved. */
  onSave?: () => void | Promise<void>
  onDiscard?: () => void
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

/** The "You have unsaved changes" bar. */
export class UnsavedChangesBarController {
  private events: AbortController | undefined
  private announcer: Announcer | undefined
  private origin: FocusOrigin | undefined
  private dirty = false
  private spoken = ''
  /** The last action was a save, so the disappearing bar means success. */
  private saved = false
  private readonly action = new PendingAction(() => this.sync())

  private messageEl!: HTMLSpanElement
  private errorEl!: HTMLSpanElement
  private discardBtn!: HTMLButtonElement
  private saveBtn!: HTMLButtonElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => UnsavedChangesBarOptions,
  ) {}

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()
    this.announcer = new Announcer()
    this.origin = new FocusOrigin(this.root, signal)
    this.discardBtn.addEventListener('click', () => {
      if (this.unavailable) return
      this.saved = false
      this.action.failed = false
      this.readOptions().onDiscard?.()
      this.sync()
    }, { signal })
    this.saveBtn.addEventListener('click', () => {
      if (this.unavailable) return
      this.saved = true
      this.action.start(this.readOptions().onSave)
    }, { signal })
    this.sync()
  }

  disconnect() {
    this.events?.abort()
    this.events = undefined
    this.announcer?.dispose()
    this.announcer = undefined
    this.action.reset()
    this.dirty = false
    this.saved = false
    this.spoken = ''
  }

  sync() {
    if (!this.events) return
    const { root } = this
    const options = this.readOptions()
    const { t } = options.i18n ?? englishI18n
    const dirty = Boolean(options.dirty)
    if (!dirty) this.action.failed = false
    const busy = this.busy
    const message = options.message || t('unsavedChanges.message', 'You have unsaved changes')
    const savingLabel = options.savingLabel || t('unsavedChanges.saving', 'Saving…')

    root.setAttribute('role', 'region')
    root.setAttribute('aria-label', options.label || t('unsavedChanges.label', 'Unsaved changes'))
    root.dataset.placement = options.placement ?? 'bottom'
    root.toggleAttribute('data-disable-animation', Boolean(options.disableAnimation))
    if (busy) root.dataset.saving = 'true'
    else delete root.dataset.saving
    setText(this.messageEl, message)

    const error = busy ? '' : options.error || (this.action.failed ? options.failedLabel || t('unsavedChanges.failed', 'Could not save. Try again.') : '')
    setText(this.errorEl, error)
    this.errorEl.hidden = !error
    if (error) this.saved = false

    this.discardBtn.hidden = Boolean(options.hideDiscard)
    setText(this.discardBtn, options.discardLabel || t('unsavedChanges.discard', 'Discard'))
    setUnavailable(this.discardBtn, this.unavailable)
    setText(this.saveBtn, busy ? savingLabel : options.saveLabel || t('unsavedChanges.save', 'Save changes'))
    setUnavailable(this.saveBtn, this.unavailable, busy)

    if (this.dirty && !dirty) returnFocus(root, this.origin?.element)
    root.hidden = !dirty
    const spoken = busy ? savingLabel : dirty ? message : ''
    if (spoken !== this.spoken) {
      if (busy || (dirty && !this.dirty)) this.announcer?.announce(spoken)
      else if (!dirty && this.saved) this.announcer?.announce(options.savedLabel || t('unsavedChanges.saved', 'Changes saved'))
    }
    if (!dirty && !busy) this.saved = false
    this.spoken = spoken
    this.dirty = dirty
  }

  private get busy() { return this.action.pending || Boolean(this.readOptions().saving) }
  private get unavailable() { return this.busy || Boolean(this.readOptions().disabled) }

  private build() {
    const doc = this.root.ownerDocument
    const indicator = doc.createElement('span')
    indicator.className = 'unsaved-changes-indicator'
    indicator.setAttribute('aria-hidden', 'true')

    const text = doc.createElement('div')
    text.className = 'unsaved-changes-text'
    this.messageEl = doc.createElement('span')
    this.messageEl.className = 'unsaved-changes-message'
    this.errorEl = doc.createElement('span')
    this.errorEl.className = 'unsaved-changes-error'
    this.errorEl.setAttribute('role', 'alert')
    text.append(this.messageEl, this.errorEl)

    const actions = doc.createElement('div')
    actions.className = 'unsaved-changes-actions'
    this.discardBtn = createButton(doc, 'unsaved-changes-discard')
    this.saveBtn = createButton(doc, 'unsaved-changes-save')
    actions.append(this.discardBtn, this.saveBtn)
    this.root.replaceChildren(indicator, text, actions)
  }
}
