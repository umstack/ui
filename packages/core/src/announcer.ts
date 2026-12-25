export type AnnouncementPoliteness = 'polite' | 'assertive'

export interface AnnouncerOptions {
  /** Milliseconds between clearing the live region and writing the message. Defaults to 100. */
  delay?: number
  /** Minimum milliseconds between spoken polite announcements. Defaults to 0. */
  minInterval?: number
  /** Minimum milliseconds between spoken assertive announcements. Defaults to 0. */
  assertiveMinInterval?: number
}

export interface AnnounceOptions {
  /** Bypass the minimum interval when an announcement must speak right away. */
  immediate?: boolean
}

const hiddenStyle = 'position:absolute;inline-size:1px;block-size:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap'

/** Speak status changes that have no visible text of their own, with optional rate-limiting. Call `dispose` on unmount. */
export class Announcer {
  private _regions = new Map<string, HTMLElement>()
  private _timers = new Map<AnnouncementPoliteness, ReturnType<typeof setTimeout>>()
  private _cooldowns = new Map<AnnouncementPoliteness, ReturnType<typeof setTimeout>>()
  private _queued = new Map<AnnouncementPoliteness, string>()
  private _disposed = false
  private _delay: number
  private _min: number
  private _assertiveMin: number

  constructor(options: AnnouncerOptions = {}) {
    this._delay = options.delay! >= 0 ? options.delay! : 100
    this._min = options.minInterval! > 0 ? options.minInterval! : 0
    this._assertiveMin = options.assertiveMinInterval! > 0 ? options.assertiveMinInterval! : 0
  }

  announce(message: string, politeness: AnnouncementPoliteness = 'polite', options?: AnnounceOptions): void {
    if (this._disposed || typeof document === 'undefined') return
    const text = message.trim()
    if (!text) {
      // Nothing to say any more, so an older message that still waits must not be spoken either.
      clearTimeout(this._timers.get(politeness))
      this._timers.delete(politeness)
      this._queued.delete(politeness)
      const shown = this._regions.get(politeness)
      if (shown) shown.textContent = ''
      return
    }
    const region = this._region(politeness)
    const interval = politeness === 'assertive' ? this._assertiveMin : this._min
    if (!options?.immediate && this._cooldowns.has(politeness)) {
      this._queued.set(politeness, text)
      region.textContent = ''
      return
    }
    this._queued.delete(politeness)
    clearTimeout(this._timers.get(politeness))
    if (options?.immediate) {
      clearTimeout(this._cooldowns.get(politeness))
      this._cooldowns.delete(politeness)
    }
    // Screen readers announce changes to a region they already know, including repeated messages.
    region.textContent = ''
    this._timers.set(politeness, setTimeout(() => {
      this._timers.delete(politeness)
      if (!this._disposed) this._commit(politeness, region, text, interval)
    }, this._delay))
  }

  /** Drops the messages that are shown or still waiting. An empty message does the same but keeps the interval. */
  clear(politeness?: AnnouncementPoliteness): void {
    for (const level of politeness ? [politeness] : ['polite', 'assertive'] as const) {
      clearTimeout(this._timers.get(level))
      clearTimeout(this._cooldowns.get(level))
      this._timers.delete(level)
      this._cooldowns.delete(level)
      this._queued.delete(level)
      const region = this._regions.get(level)
      if (region) region.textContent = ''
    }
  }

  dispose(): void {
    this._disposed = true
    this.clear()
    for (const region of this._regions.values()) region.remove()
    this._regions.clear()
  }

  private _commit(politeness: AnnouncementPoliteness, region: HTMLElement, text: string, interval: number): void {
    region.textContent = text
    if (interval <= 0) return
    this._cooldowns.set(politeness, setTimeout(() => {
      this._cooldowns.delete(politeness)
      const next = this._queued.get(politeness)
      // Goes the usual way: focus may be in a dialog by now, and a region that has just moved must be empty first.
      if (next !== undefined) this.announce(next, politeness)
    }, interval))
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
