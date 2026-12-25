import type { SemanticColor } from './types.js'

export type NavigationProgressPosition = 'fixed' | 'sticky' | 'static'

export interface NavigateEventLike extends Event {
  downloadRequest?: string | null
  hashChange?: boolean
  canIntercept?: boolean
}

export interface NavigationApiLike {
  addEventListener(type: string, listener: EventListener): void
  removeEventListener(type: string, listener: EventListener): void
}

export interface NavigationProgressSnapshot {
  visible: boolean
  active: boolean
  value: number
}

export interface NavigationProgressOptions {
  /** Declarative active loading flag (works with any router). */
  active?: boolean
  /** Controlled progress percentage 0..100. */
  value?: number
  /** Automatically subscribe to the browser Navigation API (`window.navigation`). Defaults to true. */
  useNavigationApi?: boolean
  /** Delay in ms before showing the bar so instant page switches do not flash. Defaults to 120. */
  delay?: number
  /** Positioning mode. Defaults to "fixed". */
  position?: NavigationProgressPosition
  /** Semantic accent color. Defaults to "primary". */
  color?: SemanticColor
  /** Accessible name for `role="progressbar"`. Defaults to "Page loading". */
  label?: string
  /** Optional Navigation API object override (e.g. for tests). */
  navigation?: NavigationApiLike | null
  /** Called whenever progress state updates. */
  onProgressChange?: (snapshot: NavigationProgressSnapshot) => void
}

export function clampNavigationProgress(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, Math.round(value)))
}

export function nextTrickleValue(current: number): number {
  if (current < 25) return current + 14
  if (current < 55) return current + 9
  if (current < 80) return current + 4
  if (current < 92) return current + 1
  return 92
}

/**
 * Drives the top loading line with Navigation API integration (`navigate`, `navigatesuccess`,
 * `navigateerror`, `currententrychange`), declarative `active`/`value` control, and imperative APIs.
 */
export class NavigationProgressController {
  private options: NavigationProgressOptions
  private readonly onChange: (snapshot: NavigationProgressSnapshot) => void
  private state: NavigationProgressSnapshot = { visible: false, active: false, value: 0 }
  private navTarget: NavigationApiLike | null = null
  private delayTimer: ReturnType<typeof setTimeout> | undefined
  private trickleTimer: ReturnType<typeof setInterval> | undefined
  private hideTimer: ReturnType<typeof setTimeout> | undefined
  private runId = 0
  private connected = false

  constructor(
    options: NavigationProgressOptions,
    onChange: (snapshot: NavigationProgressSnapshot) => void,
  ) {
    this.options = { ...options }
    this.onChange = onChange
    if (options.value !== undefined) {
      const clamped = clampNavigationProgress(options.value)
      this.state = { visible: clamped > 0 || Boolean(options.active), active: Boolean(options.active), value: clamped }
    } else if (options.active) {
      this.state = { visible: true, active: true, value: 15 }
    }
  }

  get snapshot(): NavigationProgressSnapshot {
    return { ...this.state }
  }

  connect(): void {
    if (this.connected) return
    this.connected = true
    this.attachNavigationApi()
    this.applyDeclarative()
  }

  update(options: NavigationProgressOptions): void {
    const prevUseApi = this.options.useNavigationApi
    const prevNav = this.options.navigation
    this.options = { ...options }
    if (this.connected && (prevUseApi !== options.useNavigationApi || prevNav !== options.navigation)) {
      this.detachNavigationApi()
      this.attachNavigationApi()
    }
    this.applyDeclarative()
  }

  disconnect(): void {
    this.connected = false
    this.detachNavigationApi()
    this.clearTimers()
  }

  start(): void {
    this.clearTimers()
    const token = ++this.runId
    const delay = Math.max(0, this.options.delay ?? 120)

    const begin = () => {
      if (!this.connected || this.runId !== token) return
      const initial = this.options.value !== undefined ? clampNavigationProgress(this.options.value) : 15
      this.emit({ visible: true, active: true, value: initial })
      if (this.options.value === undefined) {
        this.trickleTimer = setInterval(() => {
          if (!this.connected || this.runId !== token) return
          this.emit({ visible: true, active: true, value: nextTrickleValue(this.state.value) })
        }, 200)
      }
    }

    if (delay === 0) begin()
    else {
      this.emit({ visible: false, active: true, value: 0 })
      this.delayTimer = setTimeout(begin, delay)
    }
  }

  set(value: number): void {
    const clamped = clampNavigationProgress(value)
    this.emit({ visible: clamped > 0, active: clamped > 0 && clamped < 100, value: clamped })
  }

  done(): void {
    this.clearTimers()
    const token = ++this.runId
    if (!this.state.visible && !this.state.active) return
    if (!this.state.visible) {
      // Completed before the delay elapsed: never blink the bar.
      this.emit({ visible: false, active: false, value: 0 })
      return
    }
    this.emit({ visible: true, active: false, value: 100 })
    this.hideTimer = setTimeout(() => {
      if (!this.connected || this.runId !== token) return
      this.emit({ visible: false, active: false, value: 0 })
    }, 180)
  }

  reset(): void {
    this.clearTimers()
    this.runId++
    this.emit({ visible: false, active: false, value: 0 })
  }

  private applyDeclarative(): void {
    if (this.options.value !== undefined) {
      this.clearTimers()
      const clamped = clampNavigationProgress(this.options.value)
      this.emit({
        visible: clamped > 0 || Boolean(this.options.active),
        active: Boolean(this.options.active),
        value: clamped,
      })
      return
    }
    if (this.options.active === true && !this.state.active) {
      this.start()
    } else if (this.options.active === false && (this.state.active || this.state.visible)) {
      this.done()
    }
  }

  private resolveNavigationApi(): NavigationApiLike | null {
    if (this.options.useNavigationApi === false) return null
    if (this.options.navigation !== undefined) return this.options.navigation
    const win = typeof window !== 'undefined'
      ? (window as Window & { navigation?: NavigationApiLike })
      : undefined
    return win?.navigation ?? null
  }

  private attachNavigationApi(): void {
    const nav = this.resolveNavigationApi()
    if (!nav || typeof nav.addEventListener !== 'function') return
    this.navTarget = nav
    nav.addEventListener('navigate', this.onNavigate)
    nav.addEventListener('navigatesuccess', this.onNavigateEnd)
    nav.addEventListener('navigateerror', this.onNavigateEnd)
    nav.addEventListener('currententrychange', this.onNavigateEnd)
  }

  private detachNavigationApi(): void {
    if (!this.navTarget) return
    this.navTarget.removeEventListener('navigate', this.onNavigate)
    this.navTarget.removeEventListener('navigatesuccess', this.onNavigateEnd)
    this.navTarget.removeEventListener('navigateerror', this.onNavigateEnd)
    this.navTarget.removeEventListener('currententrychange', this.onNavigateEnd)
    this.navTarget = null
  }

  private readonly onNavigate = (event: Event): void => {
    const navEvent = event as NavigateEventLike
    if (navEvent.downloadRequest) return
    if (navEvent.hashChange) return
    this.start()
  }

  private readonly onNavigateEnd = (): void => {
    this.done()
  }

  private clearTimers(): void {
    if (this.delayTimer !== undefined) {
      clearTimeout(this.delayTimer)
      this.delayTimer = undefined
    }
    if (this.trickleTimer !== undefined) {
      clearInterval(this.trickleTimer)
      this.trickleTimer = undefined
    }
    if (this.hideTimer !== undefined) {
      clearTimeout(this.hideTimer)
      this.hideTimer = undefined
    }
  }

  private emit(next: NavigationProgressSnapshot): void {
    if (
      this.state.visible === next.visible
      && this.state.active === next.active
      && this.state.value === next.value
    ) {
      return
    }
    this.state = next
    this.onChange({ ...next })
    this.options.onProgressChange?.({ ...next })
  }
}
