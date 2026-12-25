export type AnnouncementPoliteness = 'polite' | 'assertive'

export interface AnnouncerOptions {
  /** Milliseconds between clearing the live region and writing the message. Defaults to 100. */
  delay?: number
  /** Minimum milliseconds between spoken polite announcements. Defaults to 1000. */
  minInterval?: number
  /** Minimum milliseconds between spoken assertive announcements. Defaults to 0. */
  assertiveMinInterval?: number
  /** Clock function used to measure announcement intervals. Defaults to `Date.now`. */
  now?: () => number
}

export interface AnnounceOptions {
  /** Bypass the minimum interval when an announcement must speak right away. */
  immediate?: boolean
}

const hiddenStyle = 'position:absolute;inline-size:1px;block-size:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap'
const defaultDelayMs = 100
const defaultMinIntervalMs = 1000
const defaultAssertiveMinIntervalMs = 0

function nonNegativeMs(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) && value >= 0 ? value : fallback
}

/** Speak status changes that have no visible text of their own, rate-limiting rapid bursts. Call `dispose` on unmount. */
export class Announcer {
  private _regions = new Map<string, HTMLElement>()
  private _timers = new Map<AnnouncementPoliteness, ReturnType<typeof setTimeout>>()
  private _lastSpoken = new Map<AnnouncementPoliteness, number>()
  private _disposed = false
  private readonly _delay: number
  private readonly _minInterval: number
  private readonly _assertiveMinInterval: number
  private readonly _now: () => number

  constructor(options: AnnouncerOptions = {}) {
    this._delay = nonNegativeMs(options.delay, defaultDelayMs)
    this._minInterval = nonNegativeMs(options.minInterval, defaultMinIntervalMs)
    this._assertiveMinInterval = nonNegativeMs(options.assertiveMinInterval, defaultAssertiveMinIntervalMs)
    this._now = options.now ?? (() => Date.now())
  }

  announce(message: string, politeness: AnnouncementPoliteness = 'polite', options: AnnounceOptions = {}): void {
    if (this._disposed || typeof document === 'undefined') return
    const text = message.trim()
    if (!text) return
    clearTimeout(this._timers.get(politeness))
    const region = this._region(politeness)
    // Screen readers announce changes to a region they already know, including repeated messages.
    region.textContent = ''
    const interval = politeness === 'assertive' ? this._assertiveMinInterval : this._minInterval
    const lastSpoken = this._lastSpoken.get(politeness)
    const elapsed = lastSpoken === undefined ? Infinity : Math.max(0, this._now() - lastSpoken)
    const wait = options.immediate || interval <= 0 || elapsed >= interval
      ? this._delay
      : Math.max(this._delay, interval - elapsed)
    this._timers.set(politeness, setTimeout(() => {
      this._timers.delete(politeness)
      if (this._disposed) return
      region.textContent = text
      this._lastSpoken.set(politeness, this._now())
    }, wait))
  }

  clear(politeness?: AnnouncementPoliteness): void {
    const targets: AnnouncementPoliteness[] = politeness ? [politeness] : ['polite', 'assertive']
    for (const level of targets) {
      clearTimeout(this._timers.get(level))
      this._timers.delete(level)
      const region = this._regions.get(level)
      if (region) region.textContent = ''
    }
  }

  dispose(): void {
    this._disposed = true
    for (const timer of this._timers.values()) clearTimeout(timer)
    for (const region of this._regions.values()) region.remove()
    this._timers.clear()
    this._regions.clear()
    this._lastSpoken.clear()
  }

  private _region(politeness: AnnouncementPoliteness): HTMLElement {
    let region = this._regions.get(politeness)
    if (!region) {
      region = document.createElement('div')
      region.setAttribute('role', politeness === 'assertive' ? 'alert' : 'status')
      region.setAttribute('aria-live', politeness)
      region.setAttribute('aria-atomic', 'true')
      region.dataset.umAnnouncer = politeness
      region.style.cssText = hiddenStyle
      this._regions.set(politeness, region)
    }
    // Everything outside an open modal dialog is inert, so its regions are silent.
    const root = document.activeElement?.closest('dialog[open]') ?? document.body
    if (region.parentElement !== root) root.append(region)
    return region
  }
}
