import { xIcon } from './icons.js'
import { bindToastTimer, ToastTimer } from './toast-timer.js'

export type ConnectionStatus = 'online' | 'offline' | 'reconnecting'

export interface ConnectionBarOptions {
  /** Controlled connection status. Omit to automatically follow `navigator.onLine` and window online/offline events. */
  status?: ConnectionStatus
  placement?: 'top' | 'bottom' | 'inline'
  /** Milliseconds to show the "Back online" notice before hiding. Defaults to 3000; 0 keeps it visible until dismissed. */
  onlineDuration?: number
  offlineMessage?: string
  reconnectingMessage?: string
  onlineMessage?: string
  retryLabel?: string
  dismissLabel?: string
  disableAnimation?: boolean
  onRetry?: () => void
  onStatusChange?: (status: ConnectionStatus) => void
}

/**
 * Framework-free controller for a "No connection" and "Back online" bar (item 604).
 * Reuses ToastTimer for hover/focus-paused auto-dismiss of the "Back online" notice.
 * Private window online/offline listener is a second-pass candidate for state-hooks (628).
 */
export class ConnectionBarController {
  private events: AbortController | undefined
  private timer: ToastTimer | undefined
  private stopTimerBinding: (() => void) | undefined
  private detectedStatus: ConnectionStatus = 'online'
  private lastStatus: ConnectionStatus | undefined
  private showBackOnline = false

  private messageEl!: HTMLSpanElement
  private retryBtn!: HTMLButtonElement
  private dismissBtn!: HTMLButtonElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => ConnectionBarOptions,
  ) {}

  private get doc(): Document { return this.root.ownerDocument }

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    const win = this.doc.defaultView
    this.detectedStatus = typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'online'
    this.build()

    this.timer = new ToastTimer(() => {
      this.showBackOnline = false
      this.sync()
    })
    this.stopTimerBinding = bindToastTimer(this.root, this.timer)

    if (win) {
      win.addEventListener('offline', () => {
        this.detectedStatus = 'offline'
        this.readOptions().onStatusChange?.('offline')
        this.sync()
      }, { signal })
      win.addEventListener('online', () => {
        this.detectedStatus = 'online'
        this.readOptions().onStatusChange?.('online')
        this.sync()
      }, { signal })
    }

    this.retryBtn.addEventListener('click', () => {
      this.readOptions().onRetry?.()
    }, { signal })

    this.dismissBtn.addEventListener('click', () => {
      this.timer?.stop()
      this.showBackOnline = false
      this.sync()
    }, { signal })

    this.sync()
  }

  disconnect() {
    this.timer?.stop()
    this.stopTimerBinding?.()
    this.stopTimerBinding = undefined
    this.events?.abort()
    this.events = undefined
    this.lastStatus = undefined
    this.showBackOnline = false
  }

  sync() {
    if (!this.messageEl) return
    const opts = this.readOptions()
    const status = opts.status ?? this.detectedStatus
    const previous = this.lastStatus
    this.lastStatus = status

    if (status === 'offline' || status === 'reconnecting') {
      this.timer?.stop()
      this.showBackOnline = false
    } else if (previous !== undefined && previous !== 'online') {
      this.showBackOnline = true
      const duration = opts.onlineDuration ?? 3000
      if (duration > 0) this.timer?.start(duration)
      else this.timer?.stop()
    }

    const visible = status !== 'online' || this.showBackOnline
    this.root.hidden = !visible
    this.root.dataset.status = status
    this.root.dataset.placement = opts.placement ?? 'top'
    if (opts.disableAnimation) this.root.setAttribute('data-disable-animation', '')
    else this.root.removeAttribute('data-disable-animation')

    this.root.setAttribute('role', status === 'offline' ? 'alert' : 'status')
    this.root.setAttribute('aria-live', status === 'offline' ? 'assertive' : 'polite')

    if (status === 'offline') {
      this.messageEl.textContent = opts.offlineMessage || 'No internet connection. Changes may not be saved.'
    } else if (status === 'reconnecting') {
      this.messageEl.textContent = opts.reconnectingMessage || 'Reconnecting…'
    } else if (this.showBackOnline) {
      this.messageEl.textContent = opts.onlineMessage || 'Back online'
    } else {
      this.messageEl.textContent = ''
    }

    this.retryBtn.hidden = !(status === 'offline' && opts.onRetry)
    this.retryBtn.textContent = opts.retryLabel || 'Retry'

    this.dismissBtn.hidden = !(status === 'online' && this.showBackOnline)
    this.dismissBtn.setAttribute('aria-label', opts.dismissLabel || 'Dismiss')
  }

  private build() {
    const doc = this.doc
    const dot = doc.createElement('span')
    dot.className = 'connection-bar-dot'
    dot.setAttribute('aria-hidden', 'true')

    this.messageEl = doc.createElement('span')
    this.messageEl.className = 'connection-bar-message'

    this.retryBtn = doc.createElement('button')
    this.retryBtn.type = 'button'
    this.retryBtn.className = 'connection-bar-retry'
    this.retryBtn.hidden = true

    this.dismissBtn = doc.createElement('button')
    this.dismissBtn.type = 'button'
    this.dismissBtn.className = 'connection-bar-dismiss'
    this.dismissBtn.hidden = true
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('fill', 'none')
    svg.setAttribute('stroke', 'currentColor')
    svg.setAttribute('stroke-width', '2')
    const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', xIcon)
    svg.append(path)
    this.dismissBtn.append(svg)

    this.root.replaceChildren(dot, this.messageEl, this.retryBtn, this.dismissBtn)
  }
}
