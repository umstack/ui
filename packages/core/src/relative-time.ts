export type TimestampInput = Date | number | string
export type RelativeTimeStyle = 'long' | 'short' | 'narrow'
export type RelativeTimeNumeric = 'auto' | 'always'

export interface RelativeTimeFormatOptions {
  locale?: string
  now?: TimestampInput
  style?: RelativeTimeStyle
  numeric?: RelativeTimeNumeric
  dateStyle?: Intl.DateTimeFormatOptions['dateStyle']
  timeStyle?: Intl.DateTimeFormatOptions['timeStyle']
  timeZone?: string
  exactFormat?: Intl.DateTimeFormatOptions
  invalidLabel?: string
}

export interface RelativeTimeOptions extends RelativeTimeFormatOptions {
  value: TimestampInput
  live?: boolean
  disableTooltip?: boolean
}

export interface RelativeTimeUnitSelection {
  value: number
  unit: Intl.RelativeTimeFormatUnit
  nextUpdateMs: number | null
}

export interface RelativeTimeSnapshot {
  valid: boolean
  iso: string
  relative: string
  exact: string
  nextUpdateMs: number | null
}

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const MAX_TIMER_MS = 2_147_483_647

let rtfCache: Map<string, Intl.RelativeTimeFormat> | undefined
let dtfCache: Map<string, Intl.DateTimeFormat> | undefined
const MAX_FORMATTER_CACHE = 32

function getRelativeFormatter(locale: string | undefined, style: RelativeTimeStyle, numeric: RelativeTimeNumeric): Intl.RelativeTimeFormat {
  const cache = rtfCache ??= new Map()
  const key = `${locale ?? ''}|${style}|${numeric}`
  const cached = cache.get(key)
  if (cached) return cached
  let formatter: Intl.RelativeTimeFormat
  try {
    formatter = new Intl.RelativeTimeFormat(locale, { style, numeric })
  } catch {
    formatter = new Intl.RelativeTimeFormat('en', { style, numeric })
  }
  if (cache.size >= MAX_FORMATTER_CACHE) cache.clear()
  cache.set(key, formatter)
  return formatter
}

function getDateFormatter(
  locale: string | undefined,
  dateStyle: Intl.DateTimeFormatOptions['dateStyle'],
  timeStyle: Intl.DateTimeFormatOptions['timeStyle'],
  timeZone: string | undefined,
  exactFormat: Intl.DateTimeFormatOptions | undefined,
): Intl.DateTimeFormat {
  const cache = dtfCache ??= new Map()
  const options: Intl.DateTimeFormatOptions = exactFormat
    ? (timeZone ? { timeZone, ...exactFormat } : exactFormat)
    : { dateStyle: dateStyle ?? 'medium', timeStyle: timeStyle ?? 'short', ...(timeZone ? { timeZone } : {}) }
  const key = `${locale ?? ''}|${JSON.stringify(options)}`
  const cached = cache.get(key)
  if (cached) return cached
  let formatter: Intl.DateTimeFormat
  try {
    formatter = new Intl.DateTimeFormat(locale, options)
  } catch {
    const fallback: Intl.DateTimeFormatOptions = exactFormat
      ? { ...exactFormat, timeZone: undefined }
      : { dateStyle: dateStyle ?? 'medium', timeStyle: timeStyle ?? 'short' }
    formatter = new Intl.DateTimeFormat('en', fallback)
  }
  if (cache.size >= MAX_FORMATTER_CACHE) cache.clear()
  cache.set(key, formatter)
  return formatter
}

/** Parse a Date, epoch milliseconds, or ISO/date string into a valid Date, or null. */
export function parseTimestamp(input: TimestampInput | null | undefined): Date | null {
  if (input == null) return null
  if (input instanceof Date) return Number.isFinite(input.getTime()) ? input : null
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return null
    const date = new Date(input)
    return Number.isFinite(date.getTime()) ? date : null
  }
  const trimmed = input.trim()
  if (!trimmed) return null
  const date = new Date(trimmed)
  return Number.isFinite(date.getTime()) ? date : null
}

function calendarMonthsDiff(target: Date, reference: Date): number {
  const yearDiff = target.getUTCFullYear() - reference.getUTCFullYear()
  const monthDiff = target.getUTCMonth() - reference.getUTCMonth()
  let months = yearDiff * 12 + monthDiff
  // Account for month-end dates such as Jan 31 -> Feb 28 (counts as 1 full month).
  const targetLastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  const refLastDay = new Date(Date.UTC(reference.getUTCFullYear(), reference.getUTCMonth() + 1, 0)).getUTCDate()
  const targetDay = target.getUTCDate()
  const refDay = reference.getUTCDate()
  const bothMonthEnd = targetDay === targetLastDay && refDay === refLastDay
  if (!bothMonthEnd) {
    if (months > 0 && targetDay < refDay && refDay - targetDay > 15) months -= 1
    else if (months < 0 && targetDay > refDay && targetDay - refDay > 15) months += 1
  }
  return months
}

function normalizeZero(value: number): number {
  return value === 0 ? 0 : value
}

/** Choose the most readable unit and the millisecond delay until the label could next change. */
export function selectRelativeTimeUnit(diffMs: number, target?: Date, reference?: Date): RelativeTimeUnitSelection {
  const abs = Math.abs(diffMs)
  if (abs < 45 * SECOND) {
    const value = normalizeZero(Math.round(diffMs / SECOND))
    const remainder = abs % SECOND
    const nextUpdateMs = Math.max(50, SECOND - remainder)
    return { value, unit: 'second', nextUpdateMs }
  }
  if (abs < 45 * MINUTE) {
    const value = normalizeZero(Math.round(diffMs / MINUTE))
    const remainder = abs % MINUTE
    const nextUpdateMs = Math.max(SECOND, MINUTE - remainder)
    return { value, unit: 'minute', nextUpdateMs }
  }
  if (abs < 22 * HOUR) {
    const value = normalizeZero(Math.round(diffMs / HOUR))
    const remainder = abs % HOUR
    const nextUpdateMs = Math.max(MINUTE, HOUR - remainder)
    return { value, unit: 'hour', nextUpdateMs }
  }
  if (abs < 26 * DAY) {
    const value = normalizeZero(Math.round(diffMs / DAY))
    const remainder = abs % DAY
    const nextUpdateMs = Math.min(MAX_TIMER_MS, Math.max(HOUR, DAY - remainder))
    return { value, unit: 'day', nextUpdateMs }
  }
  const months = target && reference
    ? calendarMonthsDiff(target, reference)
    : Math.round(diffMs / (30.436875 * DAY))
  if (Math.abs(months) < 11) {
    const clamped = months === 0 ? (diffMs < 0 ? -1 : 1) : months
    return { value: normalizeZero(clamped), unit: 'month', nextUpdateMs: Math.min(MAX_TIMER_MS, DAY) }
  }
  const years = Math.round(months / 12)
  const clampedYears = years === 0 ? (diffMs < 0 ? -1 : 1) : years
  return { value: normalizeZero(clampedYears), unit: 'year', nextUpdateMs: Math.min(MAX_TIMER_MS, DAY) }
}

/** Format a timestamp into a locale-aware relative string and an exact date string. */
export function formatRelativeTime(
  value: TimestampInput | null | undefined,
  options: RelativeTimeFormatOptions = {},
): RelativeTimeSnapshot {
  const invalidLabel = options.invalidLabel ?? 'Invalid date'
  const target = parseTimestamp(value)
  if (!target) {
    return { valid: false, iso: '', relative: invalidLabel, exact: invalidLabel, nextUpdateMs: null }
  }
  const reference = options.now !== undefined ? parseTimestamp(options.now) : new Date()
  if (!reference) {
    return { valid: false, iso: target.toISOString(), relative: invalidLabel, exact: invalidLabel, nextUpdateMs: null }
  }
  const diffMs = target.getTime() - reference.getTime()
  const selection = selectRelativeTimeUnit(diffMs, target, reference)
  const rtf = getRelativeFormatter(options.locale, options.style ?? 'long', options.numeric ?? 'auto')
  const dtf = getDateFormatter(options.locale, options.dateStyle, options.timeStyle, options.timeZone, options.exactFormat)
  return {
    valid: true,
    iso: target.toISOString(),
    relative: rtf.format(selection.value, selection.unit),
    exact: dtf.format(target),
    nextUpdateMs: selection.nextUpdateMs,
  }
}

export interface RelativeTimeControllerCallbacks {
  getOptions: () => RelativeTimeOptions
  onUpdate: (snapshot: RelativeTimeSnapshot) => void
}

/**
 * Schedules live relative-time updates aligned to unit boundaries and resynchronizes
 * when the document becomes visible again after backgrounding or sleep.
 */
export class RelativeTimeController {
  private timer: ReturnType<typeof setTimeout> | undefined
  private connected = false
  private readonly callbacks: RelativeTimeControllerCallbacks

  constructor(callbacks: RelativeTimeControllerCallbacks) {
    this.callbacks = callbacks
  }

  private readonly onVisibilityChange = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      this.sync()
    }
  }

  connect(): RelativeTimeSnapshot {
    if (!this.connected) {
      this.connected = true
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', this.onVisibilityChange)
      }
    }
    return this.sync()
  }

  sync(): RelativeTimeSnapshot {
    this.clearTimer()
    const options = this.callbacks.getOptions()
    const snapshot = formatRelativeTime(options.value, options)
    this.callbacks.onUpdate(snapshot)
    const shouldTick = this.connected
      && options.live !== false
      && options.now === undefined
      && snapshot.valid
      && snapshot.nextUpdateMs !== null
    if (shouldTick && snapshot.nextUpdateMs !== null) {
      this.timer = setTimeout(() => this.sync(), snapshot.nextUpdateMs)
    }
    return snapshot
  }

  disconnect() {
    this.connected = false
    this.clearTimer()
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange)
    }
  }

  private clearTimer() {
    if (this.timer !== undefined) {
      clearTimeout(this.timer)
      this.timer = undefined
    }
  }
}
