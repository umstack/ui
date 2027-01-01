import { DialogController } from './dialog.js'
import type { I18nContextValue } from './i18n/context.js'
import { englishI18n } from './i18n/labels.js'
import { createButton, PendingAction, setText, setUnavailable } from './overlay-parts.js'
import type { OverlayQueue } from './overlay-queue.js'

export interface SessionWarningOptions {
  open: boolean
  /** Seconds left. A new value while the warning is open sets the countdown again. */
  remainingSeconds: number
  /** Length of the full bar in seconds. Defaults to the longest time that was left since the warning opened. */
  totalSeconds?: number
  extending?: boolean
  title?: string
  description?: string
  staySignedInLabel?: string
  signOutLabel?: string
  /** Why staying signed in or signing out failed. Replaces `failedLabel`. */
  error?: string
  /** Shown when the promise from `onExtend` or `onSignOut` rejects. */
  failedLabel?: string
  formatRemaining?: (seconds: number) => string
  /** Spoken when the warning opens and at 60, 30, 10 and 0 seconds. */
  formatAnnouncement?: (seconds: number) => string
  /**
   * The warning takes part in the dialog queue of the document: it opens at once, above the dialog that is open,
   * and holds the others back. Pass another queue, or `false` to leave the queue alone.
   */
  queue?: boolean | OverlayQueue
  disableAnimation?: boolean
  /** Return a promise to keep the warning busy. The session gets up to ten more seconds while it is on its way. */
  onExtend?: () => void | Promise<void>
  onSignOut?: () => void | Promise<void>
  onExpire?: () => void
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

const MILESTONES = [60, 30, 10, 0]
/** How long a request to stay signed in can hold back the end of the session. A request that hangs must not keep it open. */
const EXTEND_GRACE_MS = 10_000

export function formatSessionCountdown(seconds: number): string {
  const whole = Math.max(0, Math.ceil(seconds) || 0)
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`
}

function describeRemaining(seconds: number, { t }: I18nContextValue) {
  if (seconds === 0) return t('sessionWarning.expired', 'Session expired')
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  const time = [
    ...(minutes ? [t('sessionWarning.minutes', { one: '{count} minute', other: '{count} minutes' }, { count: minutes })] : []),
    ...(rest ? [t('sessionWarning.seconds', { one: '{count} second', other: '{count} seconds' }, { count: rest })] : []),
  ].join(' ')
  return t('sessionWarning.expiresIn', 'Session expires in {time}', { time })
}

let nextSessionWarningId = 0

/** Warns that the session ends soon, with the time left and a button to stay signed in. */
export class SessionWarningController {
  private readonly id = `um-session-warning-${++nextSessionWarningId}`
  private events: AbortController | undefined
  private dialogController: DialogController | undefined
  private timer: ReturnType<typeof setInterval> | undefined
  /** The owner's value that the deadline was calculated from. */
  private source: number | undefined
  private deadline = 0
  private total = 1
  private remaining = 0
  private expired = false
  private signingOut = false
  private readonly action = new PendingAction(() => this.sync())

  private dialog!: HTMLDialogElement
  private headingEl!: HTMLHeadingElement
  private descEl!: HTMLParagraphElement
  private countdownEl!: HTMLDivElement
  private progressEl!: HTMLProgressElement
  private errorEl!: HTMLParagraphElement
  private signOutBtn!: HTMLButtonElement
  private stayBtn!: HTMLButtonElement
  private statusEl!: HTMLSpanElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => SessionWarningOptions,
  ) {}

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()
    this.dialogController = new DialogController(this.dialog, this.id)
    this.dialogController.connect(signal)
    this.stayBtn.addEventListener('click', () => this.request(false), { signal })
    this.signOutBtn.addEventListener('click', () => this.request(true), { signal })
    // A page in the background, or a computer that slept, runs timers late.
    this.root.ownerDocument.addEventListener('visibilitychange', () => { if (!this.root.ownerDocument.hidden) this.tick() }, { signal })
    this.sync()
  }

  disconnect() {
    this.stop()
    this.events?.abort()
    this.events = undefined
    this.dialogController = undefined
    this.action.reset()
  }

  sync() {
    if (!this.events) return
    const options = this.readOptions()
    const { t } = options.i18n ?? englishI18n
    if (!options.open) {
      this.stop()
      this.action.reset()
    } else if (this.source === undefined || !Object.is(options.remainingSeconds, this.source)) {
      this.restart(options)
    }
    const { busy } = this

    setText(this.headingEl, options.title || t('sessionWarning.title', 'Your session is about to expire'))
    setText(this.descEl, options.description || t('sessionWarning.description', 'You will be signed out soon due to inactivity.'))
    const error = busy ? '' : options.error || (this.action.failed ? options.failedLabel || t('sessionWarning.failed', 'That did not work. Try again.') : '')
    setText(this.errorEl, error)
    this.errorEl.hidden = !error
    setText(this.stayBtn, options.staySignedInLabel || t('sessionWarning.stay', 'Stay signed in'))
    setText(this.signOutBtn, options.signOutLabel || t('sessionWarning.signOut', 'Sign out'))
    setUnavailable(this.stayBtn, busy, busy)
    setUnavailable(this.signOutBtn, busy)
    this.dialog.toggleAttribute('data-disable-animation', Boolean(options.disableAnimation))
    this.renderTime(options)

    this.dialogController?.update({
      open: Boolean(options.open),
      keyboardDismissDisabled: true,
      queue: options.queue ?? true,
      queuePriority: 'immediate',
      headingSelector: '.alert-dialog-heading',
      bodySelector: '.session-warning-description',
      initialFocus: () => this.stayBtn,
      // Browsers close a dialog by force when someone insists on Escape or Back. The session still ends, so show it again.
      onRequestClose: reason => { if (reason === 'native') this.sync() },
    })
  }

  private request(signOut: boolean) {
    if (this.busy) return
    this.signingOut = signOut
    const { onExtend, onSignOut } = this.readOptions()
    this.action.start(signOut ? onSignOut : onExtend)
  }

  private get busy() { return this.action.pending || Boolean(this.readOptions().extending) }

  private restart(options: SessionWarningOptions) {
    const seconds = Math.max(0, Math.floor(options.remainingSeconds) || 0)
    const first = this.source === undefined
    this.total = Math.max(1, Math.floor(options.totalSeconds ?? 0) || (first ? seconds : Math.max(this.total, seconds)))
    this.source = options.remainingSeconds
    this.deadline = Date.now() + seconds * 1000
    this.expired = false
    const previous = this.remaining
    this.remaining = seconds
    if (first || seconds > previous) this.announce(options)
    clearInterval(this.timer)
    this.timer = setInterval(() => this.tick(), 1000)
  }

  private stop() {
    clearInterval(this.timer)
    this.timer = undefined
    this.source = undefined
    if (this.events) setText(this.statusEl, '')
  }

  private tick() {
    if (this.timer === undefined) return
    const options = this.readOptions()
    const previous = this.remaining
    this.remaining = Math.max(0, Math.ceil((this.deadline - Date.now()) / 1000))
    this.renderTime(options)
    if (MILESTONES.some(milestone => previous > milestone && this.remaining <= milestone)) this.announce(options)
    if (this.remaining > 0 || this.expired) return
    // A request to stay that is still on its way may save the session.
    const extending = options.extending || (this.action.pending && !this.signingOut)
    if (extending && Date.now() < this.deadline + EXTEND_GRACE_MS) return
    this.expired = true
    clearInterval(this.timer)
    options.onExpire?.()
  }

  private announce(options: SessionWarningOptions) {
    const { formatAnnouncement, i18n = englishI18n } = options
    setText(this.statusEl, formatAnnouncement ? formatAnnouncement(this.remaining) : describeRemaining(this.remaining, i18n))
  }

  private renderTime(options: SessionWarningOptions) {
    setText(this.countdownEl, (options.formatRemaining ?? formatSessionCountdown)(this.remaining))
    this.progressEl.max = this.total
    this.progressEl.value = Math.min(this.total, this.remaining)
  }

  private build() {
    const doc = this.root.ownerDocument
    const dialog = this.dialog = doc.createElement('dialog')
    dialog.className = 'alert-dialog session-warning'
    dialog.setAttribute('role', 'alertdialog')
    Object.assign(dialog.dataset, { size: 'sm', placement: 'center', backdrop: 'opaque' })

    const header = doc.createElement('header')
    header.className = 'alert-dialog-header'
    this.headingEl = doc.createElement('h2')
    this.headingEl.className = 'alert-dialog-heading'
    header.append(this.headingEl)

    this.descEl = doc.createElement('p')
    this.descEl.className = 'session-warning-description'
    // `timer` is silent on its own; the status below speaks at the times that matter.
    this.countdownEl = doc.createElement('div')
    this.countdownEl.className = 'session-warning-countdown'
    this.countdownEl.setAttribute('role', 'timer')
    this.progressEl = doc.createElement('progress')
    this.progressEl.className = 'session-warning-progress'
    this.progressEl.setAttribute('aria-hidden', 'true')
    const meter = doc.createElement('div')
    meter.className = 'session-warning-meter'
    meter.append(this.countdownEl, this.progressEl)
    this.errorEl = doc.createElement('p')
    this.errorEl.className = 'session-warning-error'
    this.errorEl.setAttribute('role', 'alert')
    const body = doc.createElement('div')
    body.className = 'alert-dialog-body session-warning-body'
    body.append(this.descEl, meter, this.errorEl)

    this.signOutBtn = createButton(doc, 'session-warning-signout')
    this.stayBtn = createButton(doc, 'session-warning-stay')
    const footer = doc.createElement('footer')
    footer.className = 'alert-dialog-footer session-warning-footer'
    footer.append(this.signOutBtn, this.stayBtn)

    this.statusEl = doc.createElement('span')
    this.statusEl.className = 'session-warning-status'
    this.statusEl.setAttribute('role', 'status')
    dialog.append(header, body, footer, this.statusEl)
    this.root.replaceChildren(dialog)
  }
}
