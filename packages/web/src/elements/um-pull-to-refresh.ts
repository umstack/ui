import { PullToRefreshController } from '@umstack/core'
import type { PullToRefreshOptions } from '@umstack/core'
import '@umstack/core/css/pull-to-refresh'
import { ChildAdopter } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { PullToRefreshOptions, PullToRefreshState } from '@umstack/core'

export class UmPullToRefresh extends HTMLElement {
  static observedAttributes = [
    'threshold', 'refreshing', 'disabled', 'show-refresh-button',
    'pull-label', 'release-label', 'refreshing-label', 'complete-label',
    'refresh-button-label', 'failed-label', 'disable-animation',
  ]

  private root: HTMLDivElement | undefined
  private adopter: ChildAdopter | undefined
  private controller: PullToRefreshController | undefined
  private stopI18n: (() => void) | undefined
  private refreshHandler: PullToRefreshOptions['onRefresh']

  get onRefresh() { return this.refreshHandler }
  set onRefresh(fn: PullToRefreshOptions['onRefresh']) { this.refreshHandler = fn; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.root.className = 'pull-to-refresh'
      const content = document.createElement('div')
      content.className = 'pull-to-refresh-content'
      this.root.append(content)
      this.append(this.root)
      this.adopter = new ChildAdopter(this, this.root, () => content)
      this.controller = new PullToRefreshController(this.root, () => this.options())
    }
    this.adopter!.connect()
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.adopter?.disconnect()
    this.controller?.disconnect()
  }
  connectedMoveCallback() {
    // A state-preserving move keeps the open parts and focus.
  }
  attributeChangedCallback() { this.controller?.sync() }

  private options(): PullToRefreshOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const threshold = attr('threshold')
    return {
      i18n: getElementI18n(this),
      threshold: threshold !== undefined ? Number(threshold) : undefined,
      refreshing: this.hasAttribute('refreshing') ? this.getAttribute('refreshing') !== 'false' : undefined,
      disabled: this.hasAttribute('disabled'),
      showRefreshButton: this.hasAttribute('show-refresh-button'),
      pullLabel: attr('pull-label'),
      releaseLabel: attr('release-label'),
      refreshingLabel: attr('refreshing-label'),
      completeLabel: attr('complete-label'),
      refreshButtonLabel: attr('refresh-button-label'),
      failedLabel: attr('failed-label'),
      disableAnimation: this.hasAttribute('disable-animation'),
      onRefresh: () => {
        this.dispatchEvent(new CustomEvent('um-refresh', { bubbles: true, composed: true }))
        return this.refreshHandler?.()
      },
    }
  }
}
