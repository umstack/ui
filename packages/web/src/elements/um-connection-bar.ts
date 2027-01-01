import { ConnectionBarController } from '@umstack/core'
import type { ConnectionBarOptions } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/connection-bar'

export type { ConnectionBarOptions, ConnectionStatus } from '@umstack/core'

export class UmConnectionBar extends HTMLElement {
  static observedAttributes = [
    'status', 'placement', 'online-duration', 'offline-message', 'reconnecting-message',
    'online-message', 'retry-label', 'dismiss-label', 'offline-delay', 'show-retry', 'disable-animation',
  ]

  private root: HTMLDivElement | undefined
  private controller: ConnectionBarController | undefined
  private stopI18n: (() => void) | undefined
  private retryHandler: ConnectionBarOptions['onRetry']
  private statusHandler: ConnectionBarOptions['onStatusChange']
  private connectionCheck: ConnectionBarOptions['checkConnection']

  get onRetry() { return this.retryHandler }
  set onRetry(fn: ConnectionBarOptions['onRetry']) { this.retryHandler = fn; this.controller?.sync() }
  get onStatusChange() { return this.statusHandler }
  set onStatusChange(fn: ConnectionBarOptions['onStatusChange']) { this.statusHandler = fn; this.controller?.sync() }
  get checkConnection() { return this.connectionCheck }
  set checkConnection(fn: ConnectionBarOptions['checkConnection']) { this.connectionCheck = fn; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.root.className = 'connection-bar'
      this.append(this.root)
      this.controller = new ConnectionBarController(this.root, () => this.options())
    }
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }
  connectedMoveCallback() {
    // A state-preserving move keeps the open parts and focus.
  }
  attributeChangedCallback() { this.controller?.sync() }

  private options(): ConnectionBarOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const status = attr('status')
    const placement = attr('placement')
    const duration = attr('online-duration')
    const delay = attr('offline-delay')
    return {
      i18n: getElementI18n(this),
      status: status === 'online' || status === 'offline' || status === 'reconnecting' ? status : undefined,
      placement: placement === 'bottom' || placement === 'inline' ? placement : 'top',
      onlineDuration: duration !== undefined ? Number(duration) : undefined,
      offlineMessage: attr('offline-message'),
      reconnectingMessage: attr('reconnecting-message'),
      onlineMessage: attr('online-message'),
      retryLabel: attr('retry-label'),
      dismissLabel: attr('dismiss-label'),
      offlineDelay: delay !== undefined ? Number(delay) : undefined,
      checkConnection: this.connectionCheck,
      disableAnimation: this.hasAttribute('disable-animation'),
      onRetry: this.retryHandler || this.connectionCheck || this.hasAttribute('show-retry')
        ? () => {
            this.dispatchEvent(new CustomEvent('um-retry', { bubbles: true, composed: true }))
            return this.retryHandler?.()
          }
        : undefined,
      onStatusChange: next => {
        this.dispatchEvent(new CustomEvent('um-status-change', { detail: { status: next }, bubbles: true, composed: true }))
        this.statusHandler?.(next)
      },
    }
  }
}
