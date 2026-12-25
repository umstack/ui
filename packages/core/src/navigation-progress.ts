import { motionDurations } from './motion.js'
import type { SemanticColor } from './types.js'

export type NavigationProgressPosition = 'fixed' | 'sticky' | 'static'

export interface NavigateEventLike extends Event {
  /** The file name of a download, `""` for `<a download>` without one, and `null` for every other navigation. */
  downloadRequest?: string | null
  destination?: { url: string; sameDocument: boolean }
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
  /** Controlled progress percentage 0..100. The bar hides after 100. */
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

/** A full page load that turns out to be a file or an empty answer reports no end, so the bar gives up. */
const UNCONFIRMED_LOAD_TIMEOUT = 10_000
const FIRST_VALUE = 15
const LAST_TRICKLE_VALUE = 92

const hidden: NavigationProgressSnapshot = { visible: false, active: false, value: 0 }

/**
 * Drives the top loading line from the Navigation API (`navigate`, `navigatesuccess`, `navigateerror`),
 * the declarative `active` and `value` options, or direct calls. Browsers without the Navigation API
 * use the last two.
 */
export class NavigationProgressController {
  private options: NavigationProgressOptions
  private readonly onChange: (snapshot: NavigationProgressSnapshot) => void
  private state: NavigationProgressSnapshot
  private navTarget: NavigationApiLike | null = null
  private delayTimer: ReturnType<typeof setTimeout> | undefined
  private trickleTimer: ReturnType<typeof setInterval> | undefined
  private hideTimer: ReturnType<typeof setTimeout> | undefined
  private unconfirmedTimer: ReturnType<typeof setTimeout> | undefined
  /** Where the bar stood before it ran to 100, for a navigation that starts while it still shows. */
  private reached = FIRST_VALUE
  private connected = false

  constructor(
    options: NavigationProgressOptions,
    onChange: (snapshot: NavigationProgressSnapshot) => void,
  ) {
    this.options = { ...options }
    this.onChange = onChange
    const value = options.value === undefined ? 0 : clampNavigationProgress(options.value)
    // Without a value the delay still has to pass, on the server too.
    this.state = value < 100
      ? { visible: value > 0, active: Boolean(options.active), value }
      : hidden
  }

  get snapshot(): NavigationProgressSnapshot {
    return { ...this.state }
  }

  connect(): void {
    if (this.connected) return
    this.connected = true
    this.attachNavigationApi()
    if (typeof window !== 'undefined') window.addEventListener('pageshow', this.onPageShow)
    if (this.options.value !== undefined) this.set(this.options.value)
    else if (this.options.active) this.start()
  }

  update(options: NavigationProgressOptions): void {
    const previous = this.options
    this.options = { ...options }
    if (!this.connected) return
    if (previous.useNavigationApi !== options.useNavigationApi || previous.navigation !== options.navigation) {
      this.detachNavigationApi()
      this.attachNavigationApi()
    }
    // Only a change counts: an owner that always passes `active={false}` must not end a browser navigation.
    if (options.value !== undefined) {
      if (previous.value !== options.value || previous.active !== options.active) this.set(options.value)
    } else if (previous.value !== undefined || previous.active !== options.active) {
      if (options.active) this.start()
      else this.done()
    }
  }

  disconnect(): void {
    this.connected = false
    this.detachNavigationApi()
    if (typeof window !== 'undefined') window.removeEventListener('pageshow', this.onPageShow)
    this.clearTimers()
    this.state = hidden
  }

  /** Show the bar after the delay. A bar that already shows continues from where it stands. */
  start(): void {
    if (!this.connected) return
    if (this.state.visible) {
      const from = this.state.active && this.state.value < 100 ? this.state.value : this.reached
      this.clearTimers()
      this.run(from)
      return
    }
    this.clearTimers()
    this.emit({ ...hidden, active: true })
    this.delayTimer = setTimeout(() => this.run(FIRST_VALUE), Math.max(0, this.options.delay ?? 120))
  }

  /** Show an exact value. 100 ends the run. */
  set(value: number): void {
    const next = clampNavigationProgress(value)
    if (next >= 100) {
      this.done()
      return
    }
    this.clearTimers()
    this.emit({ visible: next > 0, active: next > 0 || Boolean(this.options.active), value: next })
  }

  done(): void {
    this.clearTimers()
    if (!this.state.visible) {
      // Finished before the delay passed: never blink the bar.
      this.emit(hidden)
      return
    }
    if (this.state.value < 100) this.reached = this.state.value
    this.emit({ visible: true, active: false, value: 100 })
    this.hideTimer = setTimeout(() => this.emit(hidden), motionDurations.normal)
  }

  reset(): void {
    this.clearTimers()
    this.emit(hidden)
  }

  private run(from: number): void {
    this.emit({ visible: true, active: true, value: from })
    if (from >= LAST_TRICKLE_VALUE) return
    this.trickleTimer = setInterval(() => {
      const value = nextTrickleValue(this.state.value)
      if (value >= LAST_TRICKLE_VALUE) clearInterval(this.trickleTimer)
      this.emit({ visible: true, active: true, value })
    }, 200)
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
    nav.addEventListener('currententrychange', this.onEntryChange)
  }

  private detachNavigationApi(): void {
    if (!this.navTarget) return
    this.navTarget.removeEventListener('navigate', this.onNavigate)
    this.navTarget.removeEventListener('navigatesuccess', this.onNavigateEnd)
    this.navTarget.removeEventListener('navigateerror', this.onNavigateEnd)
    this.navTarget.removeEventListener('currententrychange', this.onEntryChange)
    this.navTarget = null
  }

  /** The owner's own `active` or `value` wins over what the browser reports. */
  private get ownerDriven(): boolean {
    return this.options.value !== undefined || this.options.active === true
  }

  private readonly onNavigate = (event: Event): void => {
    const { downloadRequest, hashChange, destination } = event as NavigateEventLike
    if (this.ownerDriven || hashChange || (downloadRequest !== null && downloadRequest !== undefined)) return
    // `mailto:` and similar links open another application.
    if (destination && !/^https?:/i.test(destination.url)) return
    this.start()
    if (!destination?.sameDocument) {
      this.unconfirmedTimer = setTimeout(() => this.done(), UNCONFIRMED_LOAD_TIMEOUT)
    }
  }

  /**
   * The address changed inside this document, so a router took the navigation over and the browser
   * will report its end. The new page is not ready yet.
   */
  private readonly onEntryChange = (): void => {
    clearTimeout(this.unconfirmedTimer)
  }

  private readonly onNavigateEnd = (): void => {
    if (!this.ownerDriven) this.done()
  }

  private readonly onPageShow = (event: PageTransitionEvent): void => {
    if (event.persisted && !this.ownerDriven) this.reset()
  }

  private clearTimers(): void {
    clearTimeout(this.delayTimer)
    clearInterval(this.trickleTimer)
    clearTimeout(this.hideTimer)
    clearTimeout(this.unconfirmedTimer)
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
