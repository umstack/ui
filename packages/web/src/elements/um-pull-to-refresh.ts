import { PullToRefreshController } from '@umstack/core'
import type { PullToRefreshOptions } from '@umstack/core'
import '@umstack/core/css/pull-to-refresh'

export type { PullToRefreshOptions, PullToRefreshState } from '@umstack/core'

export class UmPullToRefresh extends HTMLElement {
  static observedAttributes = [
    'threshold', 'refreshing', 'disabled', 'show-refresh-button',
    'pull-label', 'release-label', 'refreshing-label', 'complete-label',
    'refresh-button-label', 'disable-animation',
  ]

  private root: HTMLDivElement | undefined
  private controller: PullToRefreshController | undefined
  private refreshHandler: PullToRefreshOptions['onRefresh']

  get onRefresh() { return this.refreshHandler }
  set onRefresh(fn: PullToRefreshOptions['onRefresh']) { this.refreshHandler = fn; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      const existing = [...this.childNodes]
      this.root = document.createElement('div')
      this.root.className = 'pull-to-refresh'
      const content = document.createElement('div')
      content.className = 'pull-to-refresh-content'
      content.append(...existing)
      this.root.append(content)
      this.append(this.root)
      this.controller = new PullToRefreshController(this.root, () => this.options())
    }
    this.controller!.connect()
  }

  disconnectedCallback() { this.controller?.disconnect() }
  attributeChangedCallback() { this.controller?.sync() }

  private options(): PullToRefreshOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const threshold = attr('threshold')
    return {
      threshold: threshold !== undefined ? Number(threshold) : undefined,
      refreshing: this.hasAttribute('refreshing') ? this.getAttribute('refreshing') !== 'false' : undefined,
      disabled: this.hasAttribute('disabled'),
      showRefreshButton: this.hasAttribute('show-refresh-button'),
      pullLabel: attr('pull-label'),
      releaseLabel: attr('release-label'),
      refreshingLabel: attr('refreshing-label'),
      completeLabel: attr('complete-label'),
      refreshButtonLabel: attr('refresh-button-label'),
      disableAnimation: this.hasAttribute('disable-animation'),
      onRefresh: () => {
        this.dispatchEvent(new CustomEvent('um-refresh', { bubbles: true, composed: true }))
        return this.refreshHandler?.()
      },
    }
  }
}
