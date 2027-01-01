import { SessionWarningController } from '@umstack/core'
import type { OverlayQueue, SessionWarningOptions } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/alert-dialog'
import '@umstack/core/css/session-warning'

export type { SessionWarningOptions } from '@umstack/core'

export class UmSessionWarning extends HTMLElement {
  static observedAttributes = [
    'open', 'remaining-seconds', 'total-seconds', 'extending', 'title',
    'description', 'stay-signed-in-label', 'sign-out-label', 'queue', 'error', 'failed-label', 'disable-animation',
  ]

  private root: HTMLDivElement | undefined
  private controller: SessionWarningController | undefined
  private customQueue: OverlayQueue | undefined
  private stopI18n: (() => void) | undefined
  private extendHandler: SessionWarningOptions['onExtend']
  private signOutHandler: SessionWarningOptions['onSignOut']
  private expireHandler: SessionWarningOptions['onExpire']
  private remainingFormatter: SessionWarningOptions['formatRemaining']
  private announcementFormatter: SessionWarningOptions['formatAnnouncement']

  get open() { return this.hasAttribute('open') }
  set open(value: boolean) { this.toggleAttribute('open', value) }
  get queue(): boolean | OverlayQueue { return this.customQueue ?? this.getAttribute('queue') !== 'false' }
  set queue(value: boolean | OverlayQueue) {
    if (typeof value === 'boolean') { this.customQueue = undefined; this.setAttribute('queue', String(value)) }
    else { this.customQueue = value; this.controller?.sync() }
  }
  get onExtend() { return this.extendHandler }
  set onExtend(fn: SessionWarningOptions['onExtend']) { this.extendHandler = fn; this.controller?.sync() }
  get onSignOut() { return this.signOutHandler }
  set onSignOut(fn: SessionWarningOptions['onSignOut']) { this.signOutHandler = fn; this.controller?.sync() }
  get onExpire() { return this.expireHandler }
  set onExpire(fn: SessionWarningOptions['onExpire']) { this.expireHandler = fn; this.controller?.sync() }
  get formatRemaining() { return this.remainingFormatter }
  set formatRemaining(fn: SessionWarningOptions['formatRemaining']) { this.remainingFormatter = fn; this.controller?.sync() }
  get formatAnnouncement() { return this.announcementFormatter }
  set formatAnnouncement(fn: SessionWarningOptions['formatAnnouncement']) { this.announcementFormatter = fn; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.append(this.root)
      this.controller = new SessionWarningController(this.root, () => this.options())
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

  private options(): SessionWarningOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const totalAttr = attr('total-seconds')
    return {
      i18n: getElementI18n(this),
      open: this.hasAttribute('open'),
      remainingSeconds: Number(attr('remaining-seconds') ?? 60),
      totalSeconds: totalAttr !== undefined ? Number(totalAttr) : undefined,
      extending: this.hasAttribute('extending'),
      title: attr('title'),
      description: attr('description'),
      staySignedInLabel: attr('stay-signed-in-label'),
      signOutLabel: attr('sign-out-label'),
      queue: this.queue,
      error: attr('error'),
      failedLabel: attr('failed-label'),
      formatRemaining: this.remainingFormatter,
      formatAnnouncement: this.announcementFormatter,
      disableAnimation: this.hasAttribute('disable-animation'),
      onExtend: () => {
        this.dispatchEvent(new CustomEvent('um-extend', { bubbles: true, composed: true }))
        return this.extendHandler?.()
      },
      onSignOut: () => {
        this.dispatchEvent(new CustomEvent('um-sign-out', { bubbles: true, composed: true }))
        return this.signOutHandler?.()
      },
      onExpire: () => {
        this.dispatchEvent(new CustomEvent('um-expire', { bubbles: true, composed: true }))
        this.expireHandler?.()
      },
    }
  }
}
