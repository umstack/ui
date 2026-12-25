import { SessionWarningController } from '@umstack/core'
import type { OverlayQueue, SessionWarningOptions } from '@umstack/core'
import '@umstack/core/css/alert-dialog'
import '@umstack/core/css/session-warning'

export type { SessionWarningOptions } from '@umstack/core'

export class UmSessionWarning extends HTMLElement {
  static observedAttributes = [
    'open', 'remaining-seconds', 'total-seconds', 'extending', 'title',
    'description', 'stay-signed-in-label', 'sign-out-label', 'queue', 'disable-animation',
  ]

  private root: HTMLDivElement | undefined
  private controller: SessionWarningController | undefined
  private customQueue: OverlayQueue | undefined
  private extendHandler: SessionWarningOptions['onExtend']
  private signOutHandler: SessionWarningOptions['onSignOut']
  private expireHandler: SessionWarningOptions['onExpire']

  get open() { return this.hasAttribute('open') }
  set open(value: boolean) { this.toggleAttribute('open', value) }
  get queue(): boolean | OverlayQueue { return this.customQueue ?? this.hasAttribute('queue') }
  set queue(value: boolean | OverlayQueue) {
    if (typeof value === 'boolean') { this.customQueue = undefined; this.toggleAttribute('queue', value) }
    else { this.customQueue = value; this.controller?.sync() }
  }
  get onExtend() { return this.extendHandler }
  set onExtend(fn: SessionWarningOptions['onExtend']) { this.extendHandler = fn; this.controller?.sync() }
  get onSignOut() { return this.signOutHandler }
  set onSignOut(fn: SessionWarningOptions['onSignOut']) { this.signOutHandler = fn; this.controller?.sync() }
  get onExpire() { return this.expireHandler }
  set onExpire(fn: SessionWarningOptions['onExpire']) { this.expireHandler = fn; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.append(this.root)
      this.controller = new SessionWarningController(this.root, () => this.options())
    }
    this.controller!.connect()
  }

  disconnectedCallback() { this.controller?.disconnect() }
  attributeChangedCallback() { this.controller?.sync() }

  private options(): SessionWarningOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const totalAttr = attr('total-seconds')
    return {
      open: this.hasAttribute('open'),
      remainingSeconds: Number(attr('remaining-seconds') ?? 60),
      totalSeconds: totalAttr !== undefined ? Number(totalAttr) : undefined,
      extending: this.hasAttribute('extending'),
      title: attr('title'),
      description: attr('description'),
      staySignedInLabel: attr('stay-signed-in-label'),
      signOutLabel: attr('sign-out-label'),
      queue: this.customQueue ?? (this.hasAttribute('queue') ? true : undefined),
      disableAnimation: this.hasAttribute('disable-animation'),
      onExtend: () => {
        this.dispatchEvent(new CustomEvent('um-extend', { bubbles: true, composed: true }))
        return this.extendHandler?.()
      },
      onSignOut: () => {
        this.dispatchEvent(new CustomEvent('um-sign-out', { bubbles: true, composed: true }))
        this.signOutHandler?.()
      },
      onExpire: () => {
        this.dispatchEvent(new CustomEvent('um-expire', { bubbles: true, composed: true }))
        this.expireHandler?.()
      },
    }
  }
}
