import { createMediaQuery, reducedMotionQuery } from './media-query.js'
import { createNumberFormat } from './number-format.js'

export type CountUpEasing = 'easeOut' | 'linear'

export interface CountUpFormatOptions {
  /** Defaults to `en-US` on both server and client, so hydration matches. */
  locale?: string
  /** Fixed number of fraction digits. By default the final number decides, and the moving one uses the same. */
  decimals?: number
  formatOptions?: Intl.NumberFormatOptions
  prefix?: string
  suffix?: string
  invalidLabel?: string
}

export interface CountUpOptions extends CountUpFormatOptions {
  value: number
  from?: number
  duration?: number
  easing?: CountUpEasing
  startOnVisible?: boolean
  disableAnimation?: boolean
  onComplete?: (value: number) => void
}

/** Easing curve in [0, 1] -> [0, 1]. */
export function easeCountUp(progress: number, easing: CountUpEasing = 'easeOut'): number {
  const clamped = Math.min(1, Math.max(0, progress))
  if (easing === 'linear') return clamped
  return 1 - (1 - clamped) ** 3
}

/** Interpolate between two numbers using the requested easing curve. */
export function interpolateCountUp(
  from: number,
  to: number,
  progress: number,
  easing: CountUpEasing = 'easeOut',
): number {
  if (!Number.isFinite(to)) return to
  const start = Number.isFinite(from) ? from : 0
  return start + (to - start) * easeCountUp(progress, easing)
}

/** Format a numeric value with Intl.NumberFormat, decimals, prefix, and suffix. */
export function formatCountUpValue(value: number, options: CountUpFormatOptions = {}): string {
  if (!Number.isFinite(value)) return options.invalidLabel ?? '—'
  const formatted = createNumberFormat(options.locale, {
    ...(options.decimals === undefined || Number.isNaN(options.decimals) ? undefined : fixedDigits(options.decimals)),
    ...options.formatOptions,
  }).format(value)
  return `${options.prefix ?? ''}${formatted}${options.suffix ?? ''}`
}

function fixedDigits(decimals: number): Intl.NumberFormatOptions {
  const digits = Math.min(20, Math.max(0, Math.trunc(decimals)))
  return { minimumFractionDigits: digits, maximumFractionDigits: digits }
}

/** A value on the way to 1000 is 111.11. Showing it with the digits of the final number keeps the width steady. */
function formatMovingValue(value: number, options: CountUpOptions): string {
  const { decimals, formatOptions, locale } = options
  const ownDigits = decimals !== undefined || formatOptions?.notation !== undefined
    || Object.keys(formatOptions ?? {}).some(key => key.endsWith('Digits'))
  if (ownDigits) return formatCountUpValue(value, options)
  const fraction = createNumberFormat(locale, formatOptions).formatToParts(options.value).find(part => part.type === 'fraction')
  return formatCountUpValue(value, { ...options, decimals: fraction?.value.length ?? 0 })
}

export interface CountUpControllerCallbacks {
  getOptions: () => CountUpOptions
  getElement?: () => HTMLElement | null | undefined
  /**
   * While `animating` is true, `text` is not the real value yet: hide it from screen readers and give them `finalText`.
   * It is also true while the number waits to become visible.
   */
  onFrame: (text: string, animating: boolean, finalText: string) => void
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now()
}

/**
 * Animates a number smoothly using requestAnimationFrame and stays completely still
 * whenever `prefers-reduced-motion: reduce` or `disableAnimation` is active.
 */
export class CountUpController {
  private readonly callbacks: CountUpControllerCallbacks
  private readonly motion = createMediaQuery(reducedMotionQuery)
  private unsubscribeMotion: (() => void) | undefined
  private observer: IntersectionObserver | undefined
  private rafId: number | undefined
  private connected = false
  private reducedMotion = false
  private currentNumeric: number | undefined
  private lastTarget: number | undefined
  private hasStarted = false

  constructor(callbacks: CountUpControllerCallbacks) {
    this.callbacks = callbacks
  }

  connect() {
    if (this.connected) return
    this.connected = true
    this.reducedMotion = this.motion.getSnapshot()
    this.unsubscribeMotion = this.motion.subscribe(matches => {
      if (matches === this.reducedMotion) return
      this.reducedMotion = matches
      this.sync()
    })
    this.sync()
  }

  sync() {
    if (!this.connected) return
    const options = this.callbacks.getOptions()
    const target = options.value

    if (!Number.isFinite(target)) {
      this.cancelFrame()
      this.clearObserver()
      this.currentNumeric = undefined
      this.lastTarget = undefined
      this.show(target, options, false)
      return
    }

    const skipMotion = this.reducedMotion || Boolean(options.disableAnimation) || (options.duration ?? 800) <= 0
    if (skipMotion) {
      const notify = this.lastTarget !== target || this.rafId !== undefined
      this.cancelFrame()
      this.clearObserver()
      this.hasStarted = true
      this.finishAt(options, notify)
      return
    }

    if (options.startOnVisible && !this.hasStarted) {
      const element = this.callbacks.getElement?.()
      if (element && typeof IntersectionObserver !== 'undefined') {
        const start = options.from ?? 0
        this.currentNumeric = start
        this.show(start, options, true)
        if (!this.observer) {
          this.observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) {
              this.clearObserver()
              this.hasStarted = true
              this.animateTo(this.callbacks.getOptions())
            }
          })
          this.observer.observe(element)
        }
        return
      }
    }

    if (this.lastTarget === target && this.hasStarted) {
      // Only formatting props may have changed; update text in place without restarting animation.
      const moving = this.rafId !== undefined
      this.show(moving ? this.currentNumeric ?? target : target, options, moving)
      return
    }

    this.hasStarted = true
    this.animateTo(options)
  }

  disconnect() {
    this.connected = false
    // A stopped movement continues when the component connects again.
    if (this.rafId !== undefined) this.lastTarget = undefined
    this.cancelFrame()
    this.clearObserver()
    this.unsubscribeMotion?.()
    this.unsubscribeMotion = undefined
  }

  private animateTo(options: CountUpOptions) {
    this.cancelFrame()
    const to = options.value
    const from = this.currentNumeric !== undefined ? this.currentNumeric : (options.from ?? 0)
    const duration = options.duration ?? 800
    this.lastTarget = to

    if (from === to || duration <= 0 || typeof requestAnimationFrame !== 'function') {
      this.finishAt(options, true)
      return
    }

    const startTime = nowMs()
    const step = (frameTime: number) => {
      if (!this.connected) return
      const latest = this.callbacks.getOptions()
      if (this.reducedMotion || latest.disableAnimation) {
        this.rafId = undefined
        this.finishAt(latest, true)
        return
      }
      const elapsed = Math.max(0, frameTime - startTime)
      const progress = Math.min(1, elapsed / duration)
      const value = progress >= 1 ? to : interpolateCountUp(from, to, progress, latest.easing)
      this.currentNumeric = value
      if (progress >= 1) {
        this.rafId = undefined
        this.show(to, latest, false)
        latest.onComplete?.(to)
        return
      }
      this.show(value, latest, true)
      this.rafId = requestAnimationFrame(step)
    }

    this.currentNumeric = from
    this.show(from, options, true)
    this.rafId = requestAnimationFrame(step)
  }

  private finishAt(options: CountUpOptions, notify: boolean) {
    this.currentNumeric = options.value
    this.lastTarget = options.value
    this.show(options.value, options, false)
    if (notify && Number.isFinite(options.value)) {
      options.onComplete?.(options.value)
    }
  }

  private show(value: number, options: CountUpOptions, animating: boolean) {
    const finalText = formatCountUpValue(options.value, options)
    this.callbacks.onFrame(animating ? formatMovingValue(value, options) : finalText, animating, finalText)
  }

  private cancelFrame() {
    if (this.rafId !== undefined && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId)
    }
    this.rafId = undefined
  }

  private clearObserver() {
    this.observer?.disconnect()
    this.observer = undefined
  }
}
