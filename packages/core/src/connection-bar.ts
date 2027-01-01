import { Announcer } from './announcer.js'
import type { I18nContextValue } from './i18n/context.js'
import { englishI18n } from './i18n/labels.js'
import { xIcon } from './icons.js'
import { createButton, createStrokeIcon, FocusOrigin, PendingAction, returnFocus, setText, setUnavailable } from './overlay-parts.js'
import { bindToastTimer, ToastTimer } from './toast-timer.js'

export type ConnectionStatus = 'online' | 'offline' | 'reconnecting'

export interface ConnectionBarOptions {
  /** Set it to report what your requests see. The bar follows the browser's `online` and `offline` events otherwise. */
  status?: ConnectionStatus
  /**
   * Ask your server whether it can be reached. The browser only knows whether the device has a network, so it may
   * be wrong. Asked before the bar appears, and again by the retry button.
   */
  checkConnection?: () => boolean | Promise<boolean>
  placement?: 'top' | 'bottom' | 'inline'
  /** How long the connection must be gone before the bar appears, in milliseconds. Defaults to 1000. */
  offlineDelay?: number
  /** Milliseconds to show the "Back online" notice before hiding. Defaults to 3000; 0 keeps it visible until dismissed. */
  onlineDuration?: number
  offlineMessage?: string
  reconnectingMessage?: string
  onlineMessage?: string
  retryLabel?: string
  dismissLabel?: string
  disableAnimation?: boolean
  /** Return a promise to show the reconnecting message until the attempt ends. */
  onRetry?: () => void | Promise<void>
  /** The status of the bar changed. Breaks shorter than `offlineDelay` are not reported. */
  onStatusChange?: (status: ConnectionStatus) => void
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

/** The "No connection" and "Back online" bar. */
export class ConnectionBarController {
  private events: AbortController | undefined
  private announcer: Announcer | undefined
  private origin: FocusOrigin | undefined
  private timer: ToastTimer | undefined
  private delay: ReturnType<typeof setTimeout> | undefined
  private detected: 'online' | 'offline' = 'online'
  private status: ConnectionStatus | undefined
  private showBackOnline = false
  private spoken = ''
  private language: I18nContextValue | undefined
  /** Changes with each browser event, so an answer to an older question is ignored. */
  private question = 0
  private readonly retry = new PendingAction(() => this.sync())

  private messageEl!: HTMLSpanElement
  private retryBtn!: HTMLButtonElement
  private dismissBtn!: HTMLButtonElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => ConnectionBarOptions,
  ) {}

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()
    this.announcer = new Announcer()
    this.origin = new FocusOrigin(this.root, signal)
    this.timer = new ToastTimer(() => this.dismiss())
    signal.addEventListener('abort', bindToastTimer(this.root, this.timer), { once: true })
    window.addEventListener('offline', () => this.lost(), { signal })
    window.addEventListener('online', () => {
      this.forgetQuestion()
      this.retry.reset()
      this.detect('online')
    }, { signal })
    this.retryBtn.addEventListener('click', () => {
      const { checkConnection, onRetry } = this.readOptions()
      this.retry.start<boolean | void>(async () => {
        await onRetry?.()
        return checkConnection?.()
      }, reachable => { if (reachable === true) this.detected = 'online' })
    }, { signal })
    this.dismissBtn.addEventListener('click', () => this.dismiss(), { signal })
    this.detected = 'online'
    if (navigator.onLine === false) this.lost()
    this.sync()
  }

  disconnect() {
    this.events?.abort()
    this.events = undefined
    this.announcer?.dispose()
    this.announcer = undefined
    this.timer?.stop()
    this.forgetQuestion()
    this.retry.reset()
    this.status = undefined
    this.showBackOnline = false
    this.spoken = ''
  }

  sync() {
    if (!this.events) return
    const { root } = this
    const options = this.readOptions()
    const { t } = options.i18n ?? englishI18n
    const status = options.status ?? (this.detected === 'offline' && this.retry.pending ? 'reconnecting' : this.detected)
    const previous = this.status
    this.status = status
    if (status !== 'online') {
      this.timer?.stop()
      this.showBackOnline = false
    } else if (previous !== undefined && previous !== 'online') {
      this.showBackOnline = true
      this.timer?.start(options.onlineDuration ?? 3000)
    }

    const visible = status !== 'online' || this.showBackOnline
    root.dataset.status = status
    root.dataset.placement = options.placement ?? 'top'
    root.toggleAttribute('data-disable-animation', Boolean(options.disableAnimation))
    const message = !visible ? ''
      : status === 'offline' ? options.offlineMessage || t('connectionBar.offline', 'No internet connection. Changes may not be saved.')
      : status === 'reconnecting' ? options.reconnectingMessage || t('connectionBar.reconnecting', 'Reconnecting…')
      : options.onlineMessage || t('connectionBar.online', 'Back online')
    if (visible) setText(this.messageEl, message)

    const hadFocus = root.contains(root.ownerDocument.activeElement)
    this.dismissBtn.hidden = !this.showBackOnline
    this.dismissBtn.setAttribute('aria-label', options.dismissLabel || t('connectionBar.dismiss', 'Dismiss'))
    setText(this.retryBtn, options.retryLabel || t('connectionBar.retry', 'Retry'))
    setUnavailable(this.retryBtn, status === 'reconnecting', status === 'reconnecting')
    const canRetry = status !== 'online' && Boolean(options.onRetry || (options.checkConnection && options.status === undefined))
    if (hadFocus && visible && !canRetry && this.showBackOnline) this.dismissBtn.focus({ preventScroll: true })
    if (hadFocus && !visible) returnFocus(root, this.origin?.element)
    this.retryBtn.hidden = !canRetry
    root.hidden = !visible

    // A new language changes the words, not the connection.
    const translated = status === previous && options.i18n !== this.language
    this.language = options.i18n
    if (message && message !== this.spoken && !translated) this.announcer?.announce(message, status === 'offline' ? 'assertive' : 'polite')
    this.spoken = message
    if (previous !== undefined && previous !== status) options.onStatusChange?.(status)
  }

  private lost() {
    this.forgetQuestion()
    const { question } = this
    const confirm = async () => {
      this.delay = undefined
      const { checkConnection } = this.readOptions()
      // A check that fails means that the server cannot be reached.
      const reachable = checkConnection ? await (async () => checkConnection())().catch(() => false) : false
      if (question === this.question && !reachable) this.detect('offline')
    }
    const wait = this.readOptions().offlineDelay ?? 1000
    if (wait > 0) this.delay = setTimeout(() => void confirm(), wait)
    else void confirm()
  }

  private forgetQuestion() {
    this.question++
    clearTimeout(this.delay)
    this.delay = undefined
  }

  private detect(status: 'online' | 'offline') {
    this.detected = status
    this.sync()
  }

  private dismiss() {
    this.timer?.stop()
    this.showBackOnline = false
    this.sync()
  }

  private build() {
    const doc = this.root.ownerDocument
    const dot = doc.createElement('span')
    dot.className = 'connection-bar-dot'
    dot.setAttribute('aria-hidden', 'true')
    this.messageEl = doc.createElement('span')
    this.messageEl.className = 'connection-bar-message'
    this.retryBtn = createButton(doc, 'connection-bar-retry')
    this.dismissBtn = createButton(doc, 'connection-bar-dismiss')
    this.dismissBtn.append(createStrokeIcon(doc, xIcon))
    this.root.replaceChildren(dot, this.messageEl, this.retryBtn, this.dismissBtn)
  }
}
