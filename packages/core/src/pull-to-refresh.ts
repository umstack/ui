import type { I18nContextValue } from './i18n/context.js'
import { englishI18n } from './i18n/labels.js'
import { createButton, PendingAction, setText, setUnavailable } from './overlay-parts.js'

export type PullToRefreshState = 'idle' | 'pulling' | 'ready' | 'refreshing' | 'complete' | 'failed'

export interface PullToRefreshOptions {
  /** Pull distance in pixels that starts a refresh. Defaults to 64. */
  threshold?: number
  /** Set it when the owner knows when a refresh runs. Its end is announced. */
  refreshing?: boolean
  disabled?: boolean
  /** Show the refresh button on touch screens too. It is always visible for a mouse, and on keyboard focus. */
  showRefreshButton?: boolean
  pullLabel?: string
  releaseLabel?: string
  refreshingLabel?: string
  completeLabel?: string
  /** Shown when the promise from `onRefresh` rejects. */
  failedLabel?: string
  refreshButtonLabel?: string
  disableAnimation?: boolean
  onRefresh?: () => void | Promise<void>
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

/** Movement that decides between a pull and scrolling. */
const SLOP = 6
const RESULT_DURATION = { complete: 800, failed: 4000 }

/** Pull the content down with a finger to refresh it, or press the button. */
export class PullToRefreshController {
  private events: AbortController | undefined
  private state: PullToRefreshState = 'idle'
  private pull: { x: number; y: number; active: boolean } | undefined
  private distance = 0
  private wasRefreshing = false
  private resultTimer: ReturnType<typeof setTimeout> | undefined
  private readonly action = new PendingAction(() => this.sync())

  private indicatorEl!: HTMLDivElement
  private labelEl!: HTMLSpanElement
  private refreshBtn!: HTMLButtonElement
  private contentEl!: HTMLDivElement
  private statusEl!: HTMLSpanElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => PullToRefreshOptions,
  ) {}

  get currentState(): PullToRefreshState { return this.state }

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()
    this.refreshBtn.addEventListener('click', () => this.refresh(), { signal })
    // Touch events, because the browser ends pointer events as soon as it may scroll.
    this.contentEl.addEventListener('touchstart', event => {
      this.cancelPull()
      const touch = event.touches[0]
      if (event.touches.length !== 1 || !touch || this.unavailable || !this.atTop(event.target)) return
      this.pull = { x: touch.clientX, y: touch.clientY, active: false }
    }, { signal, passive: true })
    this.contentEl.addEventListener('touchmove', event => this.movePull(event), { signal, passive: false })
    this.contentEl.addEventListener('touchend', () => {
      const ready = this.state === 'ready'
      this.cancelPull()
      if (ready) this.refresh()
    }, { signal })
    this.contentEl.addEventListener('touchcancel', () => this.cancelPull(), { signal })
    this.sync()
  }

  disconnect() {
    this.events?.abort()
    this.events = undefined
    clearTimeout(this.resultTimer)
    this.action.reset()
    this.pull = undefined
    this.wasRefreshing = false
    this.distance = 0
    this.state = 'idle'
  }

  sync() {
    if (!this.events) return
    const options = this.readOptions()
    const { t } = options.i18n ?? englishI18n
    this.root.toggleAttribute('data-disable-animation', Boolean(options.disableAnimation))
    setText(this.refreshBtn, options.refreshButtonLabel || t('pullToRefresh.refresh', 'Refresh'))
    this.refreshBtn.dataset.alwaysVisible = String(Boolean(options.showRefreshButton))

    const { refreshing } = this
    if (refreshing) {
      clearTimeout(this.resultTimer)
      this.show('refreshing', options.threshold ?? 64)
    } else if (this.wasRefreshing) {
      this.finish(this.action.failed ? 'failed' : 'complete')
    }
    this.wasRefreshing = refreshing
    if (options.disabled) this.cancelPull()
    this.render()
  }

  private get refreshing() { return this.action.pending || Boolean(this.readOptions().refreshing) }
  private get unavailable() { return this.refreshing || Boolean(this.readOptions().disabled) }

  private refresh() {
    if (this.unavailable) return
    const { onRefresh, refreshing } = this.readOptions()
    this.action.start(onRefresh, () => {
      // An action that is already done was never shown as running. With `refreshing`, the owner reports the result.
      if (!this.action.pending && refreshing === undefined && !this.wasRefreshing) this.finish('complete')
    })
  }

  private finish(result: 'complete' | 'failed') {
    this.show(result, this.readOptions().threshold ?? 64)
    clearTimeout(this.resultTimer)
    this.resultTimer = setTimeout(() => this.show('idle', 0), RESULT_DURATION[result])
  }

  private movePull(event: TouchEvent) {
    const { pull } = this
    const touch = event.touches[0]
    if (!pull || !touch) return
    if (event.touches.length !== 1) {
      this.cancelPull()
      return
    }
    const x = touch.clientX - pull.x
    const y = touch.clientY - pull.y
    if (!pull.active) {
      if (Math.hypot(x, y) < SLOP) return
      if (y <= Math.abs(x)) {
        this.pull = undefined
        return
      }
      pull.active = true
    }
    // The finger now belongs to the pull: no scrolling, and no reload by the browser.
    if (event.cancelable) event.preventDefault()
    const threshold = this.readOptions().threshold ?? 64
    const distance = Math.round(Math.min(threshold * 1.75, Math.max(0, y) * 0.65))
    this.show(distance >= threshold ? 'ready' : 'pulling', distance)
  }

  private cancelPull() {
    this.pull = undefined
    if (this.state === 'pulling' || this.state === 'ready') this.show('idle', 0)
  }

  /** Whether nothing under the finger can scroll up. */
  private atTop(target: EventTarget | null) {
    const { contentEl } = this
    const scrollsItself = contentEl.scrollHeight > contentEl.clientHeight
    for (let node = target instanceof Element ? target : null; node; node = node.parentElement) {
      if (node.scrollTop > 0) return false
      if (node === contentEl && scrollsItself) return true
    }
    return true
  }

  private show(state: PullToRefreshState, distance: number) {
    this.state = state
    this.distance = distance
    this.render()
  }

  private render() {
    const options = this.readOptions()
    const { t } = options.i18n ?? englishI18n
    const { state } = this
    this.root.dataset.state = state
    this.root.style.setProperty('--pull-offset', `${this.distance}px`)
    setUnavailable(this.refreshBtn, this.unavailable, this.refreshing)
    const results: Partial<Record<PullToRefreshState, string>> = {
      refreshing: options.refreshingLabel || t('pullToRefresh.refreshing', 'Refreshing…'),
      complete: options.completeLabel || t('pullToRefresh.complete', 'Content updated'),
      failed: options.failedLabel || t('pullToRefresh.failed', 'Could not refresh. Try again.'),
    }
    setText(this.labelEl, results[state] ?? (state === 'ready' ? options.releaseLabel || t('pullToRefresh.release', 'Release to refresh') : options.pullLabel || t('pullToRefresh.pull', 'Pull down to refresh')))
    // The pull itself is visible only; its result is also spoken.
    if (results[state]) setText(this.statusEl, results[state])
    else if (state === 'idle') setText(this.statusEl, '')
  }

  private build() {
    const doc = this.root.ownerDocument
    this.refreshBtn = createButton(doc, 'pull-to-refresh-button')
    this.indicatorEl = doc.createElement('div')
    this.indicatorEl.className = 'pull-to-refresh-indicator'
    this.indicatorEl.setAttribute('aria-hidden', 'true')
    const spinner = doc.createElement('span')
    spinner.className = 'pull-to-refresh-spinner'
    this.labelEl = doc.createElement('span')
    this.labelEl.className = 'pull-to-refresh-label'
    this.indicatorEl.append(spinner, this.labelEl)

    // The application renders this part, so it is moved and never replaced.
    this.contentEl = this.root.querySelector<HTMLDivElement>('.pull-to-refresh-content') ?? doc.createElement('div')
    this.contentEl.classList.add('pull-to-refresh-content')
    this.statusEl = doc.createElement('span')
    this.statusEl.className = 'pull-to-refresh-status'
    this.statusEl.setAttribute('role', 'status')
    this.root.replaceChildren(this.refreshBtn, this.indicatorEl, this.contentEl, this.statusEl)
  }
}
