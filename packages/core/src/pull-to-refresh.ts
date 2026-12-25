export type PullToRefreshState = 'idle' | 'pulling' | 'ready' | 'refreshing' | 'complete'

export interface PullToRefreshOptions {
  /** Pull distance in pixels required to trigger a refresh. Defaults to 64. */
  threshold?: number
  /** Controlled refreshing indicator. */
  refreshing?: boolean
  disabled?: boolean
  /** Always keep the keyboard-accessible refresh button visible (otherwise visible on focus). */
  showRefreshButton?: boolean
  pullLabel?: string
  releaseLabel?: string
  refreshingLabel?: string
  completeLabel?: string
  refreshButtonLabel?: string
  disableAnimation?: boolean
  onRefresh?: () => void | Promise<void>
}

/**
 * Framework-free controller for pull-down-to-refresh with an accessible button alternative
 * and live status announcements (item 600).
 */
export class PullToRefreshController {
  private events: AbortController | undefined
  private state: PullToRefreshState = 'idle'
  private pulling = false
  private pointerId: number | undefined
  private startY = 0
  private pullDistance = 0
  private internalRefreshing = false
  private completeTimer: ReturnType<typeof setTimeout> | undefined

  private indicatorEl!: HTMLDivElement
  private labelEl!: HTMLSpanElement
  private refreshBtn!: HTMLButtonElement
  private contentEl!: HTMLDivElement
  private statusEl!: HTMLSpanElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => PullToRefreshOptions,
  ) {}

  private get doc(): Document { return this.root.ownerDocument }

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()

    this.refreshBtn.addEventListener('click', () => {
      void this.triggerRefresh()
    }, { signal })

    this.contentEl.addEventListener('pointerdown', event => {
      const opts = this.readOptions()
      if (opts.disabled || this.isRefreshing(opts) || event.button !== 0) return
      if (this.contentEl.scrollTop > 0) return
      this.pulling = true
      this.pointerId = event.pointerId
      this.startY = event.clientY
      this.pullDistance = 0
    }, { signal })

    this.doc.addEventListener('pointermove', event => {
      if (!this.pulling || event.pointerId !== this.pointerId) return
      const dy = event.clientY - this.startY
      if (dy <= 0) {
        this.pullDistance = 0
        this.state = 'idle'
        this.applyPull()
        return
      }
      const opts = this.readOptions()
      const threshold = opts.threshold ?? 64
      // Smooth damped resistance curve capped at 1.75x threshold.
      this.pullDistance = Math.min(Math.round(threshold * 1.75), Math.round(dy * 0.65))
      this.state = this.pullDistance >= threshold ? 'ready' : 'pulling'
      this.applyPull()
    }, { signal })

    const finishPull = (event: PointerEvent) => {
      if (!this.pulling || event.pointerId !== this.pointerId) return
      this.pulling = false
      this.pointerId = undefined
      const opts = this.readOptions()
      const threshold = opts.threshold ?? 64
      if (this.pullDistance >= threshold && !opts.disabled) {
        void this.triggerRefresh()
      } else {
        this.pullDistance = 0
        this.state = 'idle'
        this.applyPull()
      }
    }
    this.doc.addEventListener('pointerup', finishPull, { signal })
    this.doc.addEventListener('pointercancel', finishPull, { signal })

    this.sync()
  }

  disconnect() {
    if (this.completeTimer !== undefined) {
      clearTimeout(this.completeTimer)
      this.completeTimer = undefined
    }
    this.events?.abort()
    this.events = undefined
    this.pulling = false
    this.pointerId = undefined
    this.pullDistance = 0
    this.internalRefreshing = false
    this.state = 'idle'
  }

  get currentState(): PullToRefreshState { return this.state }

  sync() {
    if (!this.indicatorEl) return
    const opts = this.readOptions()
    if (opts.disableAnimation) this.root.setAttribute('data-disable-animation', '')
    else this.root.removeAttribute('data-disable-animation')

    this.refreshBtn.textContent = opts.refreshButtonLabel || 'Refresh'
    this.refreshBtn.disabled = Boolean(opts.disabled || this.isRefreshing(opts))
    this.refreshBtn.dataset.alwaysVisible = opts.showRefreshButton ? 'true' : 'false'

    if (opts.refreshing !== undefined) {
      if (opts.refreshing) {
        this.state = 'refreshing'
        this.pullDistance = opts.threshold ?? 64
      } else if (this.state === 'refreshing') {
        this.state = 'idle'
        this.pullDistance = 0
      }
    }
    this.applyPull()
  }

  private isRefreshing(opts: PullToRefreshOptions): boolean {
    return Boolean(opts.refreshing || this.internalRefreshing)
  }

  private async triggerRefresh() {
    const opts = this.readOptions()
    if (opts.disabled || this.isRefreshing(opts)) return
    const threshold = opts.threshold ?? 64
    this.internalRefreshing = true
    this.state = 'refreshing'
    this.pullDistance = threshold
    this.applyPull()
    this.statusEl.textContent = opts.refreshingLabel || 'Refreshing…'
    try {
      await opts.onRefresh?.()
    } finally {
      if (this.events && !this.events.signal.aborted) {
        this.internalRefreshing = false
        this.state = 'complete'
        this.statusEl.textContent = opts.completeLabel || 'Content updated'
        this.applyPull()
        if (this.completeTimer !== undefined) clearTimeout(this.completeTimer)
        this.completeTimer = setTimeout(() => {
          this.completeTimer = undefined
          if (!this.events || this.events.signal.aborted) return
          if (!this.isRefreshing(this.readOptions())) {
            this.state = 'idle'
            this.pullDistance = 0
            this.applyPull()
          }
        }, 600)
      }
    }
  }

  private applyPull() {
    const opts = this.readOptions()
    this.root.dataset.state = this.state
    this.root.style.setProperty('--pull-offset', `${this.pullDistance}px`)
    this.indicatorEl.setAttribute('aria-busy', String(this.state === 'refreshing'))

    const label = this.state === 'refreshing'
      ? (opts.refreshingLabel || 'Refreshing…')
      : this.state === 'ready'
        ? (opts.releaseLabel || 'Release to refresh')
        : this.state === 'complete'
          ? (opts.completeLabel || 'Content updated')
          : (opts.pullLabel || 'Pull down to refresh')
    this.labelEl.textContent = label
  }

  private build() {
    const doc = this.doc
    const existingContent = this.root.querySelector<HTMLDivElement>('.pull-to-refresh-content')

    this.refreshBtn = doc.createElement('button')
    this.refreshBtn.type = 'button'
    this.refreshBtn.className = 'pull-to-refresh-button'

    this.indicatorEl = doc.createElement('div')
    this.indicatorEl.className = 'pull-to-refresh-indicator'
    this.indicatorEl.setAttribute('aria-hidden', 'true')

    const spinner = doc.createElement('span')
    spinner.className = 'pull-to-refresh-spinner'
    this.labelEl = doc.createElement('span')
    this.labelEl.className = 'pull-to-refresh-label'
    this.indicatorEl.append(spinner, this.labelEl)

    this.contentEl = existingContent ?? doc.createElement('div')
    this.contentEl.className = 'pull-to-refresh-content'

    this.statusEl = doc.createElement('span')
    this.statusEl.className = 'pull-to-refresh-status'
    this.statusEl.setAttribute('role', 'status')
    this.statusEl.setAttribute('aria-live', 'polite')

    this.root.replaceChildren(this.refreshBtn, this.indicatorEl, this.contentEl, this.statusEl)
  }
}
