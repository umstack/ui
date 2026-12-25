import { DialogController } from './dialog.js'
import type { OverlayQueue } from './overlay-queue.js'

export interface SessionWarningOptions {
  open: boolean
  /** Seconds remaining when the warning opens. Countdown tracks real wall-clock deadline so it stays accurate after sleep. */
  remainingSeconds: number
  /** Total warning window in seconds for the progress bar. Defaults to initial `remainingSeconds`. */
  totalSeconds?: number
  extending?: boolean
  title?: string
  description?: string
  staySignedInLabel?: string
  signOutLabel?: string
  formatRemaining?: (seconds: number) => string
  formatAnnouncement?: (seconds: number) => string
  queue?: boolean | OverlayQueue
  disableAnimation?: boolean
  onExtend?: () => void | Promise<void>
  onSignOut?: () => void
  onExpire?: () => void
}

const ANNOUNCE_MILESTONES = new Set([60, 30, 10, 0])

export function formatSessionCountdown(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds))
  const mins = Math.floor(clamped / 60)
  const secs = clamped % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

let nextSessionWarningId = 0

/**
 * Framework-free controller for a session timeout alert dialog with wall-clock deadline countdown
 * and "Stay signed in" / "Sign out" actions (item 605).
 */
export class SessionWarningController {
  private readonly id = `um-session-warning-${++nextSessionWarningId}`
  private events: AbortController | undefined
  private dialogController: DialogController | undefined
  private timer: ReturnType<typeof setInterval> | undefined
  private deadline = 0
  private totalDuration = 60
  private currentRemaining = 0
  private expiredFired = false
  private lastAnnounced: number | undefined
  private pendingExtend = false
  private wasOpen = false

  private dialog!: HTMLDialogElement
  private headingEl!: HTMLHeadingElement
  private descEl!: HTMLParagraphElement
  private countdownEl!: HTMLOutputElement
  private progressEl!: HTMLProgressElement
  private signOutBtn!: HTMLButtonElement
  private stayBtn!: HTMLButtonElement
  private statusEl!: HTMLSpanElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => SessionWarningOptions,
  ) {}

  private get doc(): Document { return this.root.ownerDocument }

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()

    this.dialogController = new DialogController(this.dialog, this.id)
    this.dialogController.connect(signal)

    this.stayBtn.addEventListener('click', () => {
      void this.handleExtend()
    }, { signal })

    this.signOutBtn.addEventListener('click', () => {
      if (this.isBusy()) return
      this.stopTimer()
      this.readOptions().onSignOut?.()
    }, { signal })

    this.doc.addEventListener('visibilitychange', () => {
      if (this.wasOpen && !this.doc.hidden) this.tick()
    }, { signal })

    this.sync()
  }

  disconnect() {
    this.stopTimer()
    this.events?.abort()
    this.events = undefined
    this.dialogController = undefined
    this.wasOpen = false
    this.pendingExtend = false
    this.expiredFired = false
    this.lastAnnounced = undefined
  }

  sync() {
    if (!this.dialog) return
    const opts = this.readOptions()
    const open = Boolean(opts.open)
    const busy = Boolean(opts.extending || this.pendingExtend)

    this.headingEl.textContent = opts.title || 'Your session is about to expire'
    this.descEl.textContent = opts.description || 'You will be signed out soon due to inactivity.'
    this.stayBtn.textContent = opts.staySignedInLabel || 'Stay signed in'
    this.signOutBtn.textContent = opts.signOutLabel || 'Sign out'
    this.stayBtn.disabled = busy
    this.signOutBtn.disabled = busy
    this.stayBtn.setAttribute('aria-busy', String(busy))

    if (opts.disableAnimation) this.dialog.setAttribute('data-disable-animation', '')
    else this.dialog.removeAttribute('data-disable-animation')

    if (open && !this.wasOpen) {
      this.wasOpen = true
      const initial = Math.max(0, Math.floor(opts.remainingSeconds))
      this.totalDuration = Math.max(1, Math.floor(opts.totalSeconds ?? initial))
      this.deadline = Date.now() + initial * 1000
      this.currentRemaining = initial
      this.expiredFired = false
      this.lastAnnounced = undefined
      this.updateCountdownUI(opts, true)
      this.startTimer()
    } else if (!open && this.wasOpen) {
      this.wasOpen = false
      this.stopTimer()
      this.statusEl.textContent = ''
      this.lastAnnounced = undefined
    } else if (open) {
      this.updateCountdownUI(opts, false)
    }

    this.dialogController?.update({
      open,
      dismissable: false,
      keyboardDismissDisabled: true,
      queue: opts.queue,
      queuePriority: 'high',
      headingSelector: '.alert-dialog-heading',
      bodySelector: '.alert-dialog-body',
      initialFocus: () => this.stayBtn,
    })
  }

  private isBusy(): boolean {
    return Boolean(this.pendingExtend || this.readOptions().extending)
  }

  private async handleExtend() {
    if (this.isBusy()) return
    const opts = this.readOptions()
    try {
      const result = opts.onExtend?.()
      if (result && typeof (result as Promise<void>).then === 'function') {
        this.pendingExtend = true
        this.sync()
        await result
      }
    } catch {
      // Owner handles error presentation.
    } finally {
      if (this.events && !this.events.signal.aborted) {
        this.pendingExtend = false
        this.sync()
      }
    }
  }

  private startTimer() {
    this.stopTimer()
    this.timer = setInterval(() => this.tick(), 1000)
  }

  private stopTimer() {
    if (this.timer !== undefined) {
      clearInterval(this.timer)
      this.timer = undefined
    }
  }

  private tick() {
    if (!this.wasOpen) return
    const remaining = Math.max(0, Math.ceil((this.deadline - Date.now()) / 1000))
    this.currentRemaining = remaining
    const opts = this.readOptions()
    this.updateCountdownUI(opts, false)
    if (remaining <= 0 && !this.expiredFired) {
      this.expiredFired = true
      this.stopTimer()
      opts.onExpire?.()
    }
  }

  private updateCountdownUI(opts: SessionWarningOptions, forceAnnounce: boolean) {
    const formatted = opts.formatRemaining
      ? opts.formatRemaining(this.currentRemaining)
      : formatSessionCountdown(this.currentRemaining)
    this.countdownEl.textContent = formatted
    this.progressEl.max = this.totalDuration
    this.progressEl.value = Math.min(this.totalDuration, this.currentRemaining)
    this.progressEl.setAttribute('aria-valuetext', formatted)

    if ((forceAnnounce || ANNOUNCE_MILESTONES.has(this.currentRemaining)) && this.lastAnnounced !== this.currentRemaining) {
      this.lastAnnounced = this.currentRemaining
      this.statusEl.textContent = opts.formatAnnouncement
        ? opts.formatAnnouncement(this.currentRemaining)
        : `Session expires in ${formatted}`
    }
  }

  private build() {
    const doc = this.doc
    this.dialog = doc.createElement('dialog')
    this.dialog.className = 'alert-dialog session-warning'
    this.dialog.setAttribute('role', 'alertdialog')
    Object.assign(this.dialog.dataset, {
      size: 'sm',
      placement: 'center',
      backdrop: 'opaque',
    })

    const header = doc.createElement('header')
    header.className = 'alert-dialog-header'
    this.headingEl = doc.createElement('h2')
    this.headingEl.className = 'alert-dialog-heading'
    header.append(this.headingEl)

    const body = doc.createElement('div')
    body.className = 'alert-dialog-body session-warning-body'

    this.descEl = doc.createElement('p')
    this.descEl.className = 'session-warning-description'

    const meter = doc.createElement('div')
    meter.className = 'session-warning-meter'

    this.countdownEl = doc.createElement('output')
    this.countdownEl.className = 'session-warning-countdown'

    this.progressEl = doc.createElement('progress')
    this.progressEl.className = 'session-warning-progress'

    meter.append(this.countdownEl, this.progressEl)
    body.append(this.descEl, meter)

    const footer = doc.createElement('footer')
    footer.className = 'alert-dialog-footer session-warning-footer'

    this.signOutBtn = doc.createElement('button')
    this.signOutBtn.type = 'button'
    this.signOutBtn.className = 'session-warning-signout'

    this.stayBtn = doc.createElement('button')
    this.stayBtn.type = 'button'
    this.stayBtn.className = 'session-warning-stay'

    footer.append(this.signOutBtn, this.stayBtn)

    this.statusEl = doc.createElement('span')
    this.statusEl.className = 'session-warning-status'
    this.statusEl.setAttribute('role', 'status')
    this.statusEl.setAttribute('aria-live', 'polite')

    this.dialog.append(header, body, footer, this.statusEl)
    this.root.replaceChildren(this.dialog)
  }
}
