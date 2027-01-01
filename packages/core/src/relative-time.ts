import type { I18nContextValue } from './i18n/context.js'
import { englishI18n, pageLocale } from './i18n/labels.js'
import { DEFAULT_LOCALE } from './number-format.js'

export type TimestampInput = Date | number | string
export type RelativeTimeStyle = 'long' | 'short' | 'narrow'
export type RelativeTimeNumeric = 'auto' | 'always'

export interface RelativeTimeFormatOptions {
  /** Defaults to `en-US` on both server and client, so hydration matches. */
  locale?: string
  /** Fixed reference clock. The text then never changes by itself. */
  now?: TimestampInput
  /** Length of the unit names. Not the CSS `style`. */
  styleFormat?: RelativeTimeStyle
  numeric?: RelativeTimeNumeric
  dateStyle?: Intl.DateTimeFormatOptions['dateStyle']
  timeStyle?: Intl.DateTimeFormatOptions['timeStyle']
  /** Defaults to the time zone of the browser. Server HTML uses UTC and says so. */
  timeZone?: string
  exactFormat?: Intl.DateTimeFormatOptions
  invalidLabel?: string
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

export interface RelativeTimeOptions extends RelativeTimeFormatOptions {
  value: TimestampInput
  /** Keeps the text up to date while time passes. Defaults to true. */
  live?: boolean
  /** Removes the tooltip and the tab stop, for example in a long table. The date stays as a native hover title. */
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

let rtfCache: Map<string, Intl.RelativeTimeFormat> | undefined
let dtfCache: Map<string, Intl.DateTimeFormat> | undefined
const MAX_FORMATTER_CACHE = 32

function getRelativeFormatter(locale: string, style: RelativeTimeStyle, numeric: RelativeTimeNumeric): Intl.RelativeTimeFormat {
  const cache = rtfCache ??= new Map()
  const key = `${locale}|${style}|${numeric}`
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

function getDateFormatter(options: RelativeTimeFormatOptions, timeZone = options.timeZone): Intl.DateTimeFormat {
  const cache = dtfCache ??= new Map()
  const locale = pageLocale(options.locale, options.i18n) || DEFAULT_LOCALE
  const format: Intl.DateTimeFormatOptions = {
    timeZone,
    ...(options.exactFormat ?? { dateStyle: options.dateStyle ?? 'medium', timeStyle: options.timeStyle ?? 'short' }),
  }
  const key = `${locale}|${JSON.stringify(format)}`
  const cached = cache.get(key)
  if (cached) return cached
  // An unknown time zone must not cost the language, and an unknown language must not cost the time zone.
  const formatter = createDateFormatter(locale, format)
    ?? createDateFormatter(locale, { ...format, timeZone: undefined })
    ?? createDateFormatter('en', format)
    ?? new Intl.DateTimeFormat('en', { ...format, timeZone: undefined })
  if (cache.size >= MAX_FORMATTER_CACHE) cache.clear()
  cache.set(key, formatter)
  return formatter
}

function createDateFormatter(locale: string, format: Intl.DateTimeFormatOptions): Intl.DateTimeFormat | undefined {
  try {
    return new Intl.DateTimeFormat(locale, format)
  } catch {
    return undefined
  }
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

/** Rounds half towards the future, so a value holds for exactly one unit while time passes. */
function roundUnits(diffMs: number, unit: number): number {
  return Math.round(diffMs / unit) || 0
}

/** Choose the most readable unit and the delay until the number or the unit changes. */
export function selectRelativeTimeUnit(diffMs: number, target?: Date, reference?: Date): RelativeTimeUnitSelection {
  const abs = Math.abs(diffMs)
  // `diffMs` only gets smaller while time passes, for past and future dates alike.
  const inUnits = (unit: Intl.RelativeTimeFormatUnit, size: number, from: number, to: number): RelativeTimeUnitSelection => {
    const value = roundUnits(diffMs, size)
    const nextValue = diffMs - (value - 0.5) * size
    const nextUnit = diffMs > 0 ? diffMs - from : to + diffMs
    // One more millisecond: at the exact boundary the old value still holds.
    return { value, unit, nextUpdateMs: Math.floor(Math.min(nextValue, nextUnit)) + 1 }
  }
  if (abs < 45 * SECOND) return inUnits('second', SECOND, -45 * SECOND, 45 * SECOND)
  if (abs < 45 * MINUTE) return inUnits('minute', MINUTE, 45 * SECOND, 45 * MINUTE)
  if (abs < 22 * HOUR) return inUnits('hour', HOUR, 45 * MINUTE, 22 * HOUR)
  if (abs < 26 * DAY) return inUnits('day', DAY, 22 * HOUR, 26 * DAY)
  const months = target && reference
    ? calendarMonthsDiff(target, reference)
    : Math.round(diffMs / (30.436875 * DAY))
  const sign = diffMs < 0 ? -1 : 1
  // Months have no fixed length, so the text is checked again every hour.
  if (Math.abs(months) < 11) return { value: months || sign, unit: 'month', nextUpdateMs: HOUR }
  return { value: Math.round(months / 12) || sign, unit: 'year', nextUpdateMs: HOUR }
}

/** Year, month, and day of a moment as they read on a calendar in the displayed time zone. */
function calendarDay(date: Date, timeZone: string | undefined): [year: number, month: number, day: number] {
  const parts = getDateFormatter({
    locale: 'en-US-u-ca-gregory-nu-latn',
    timeZone,
    exactFormat: { year: 'numeric', month: 'numeric', day: 'numeric' },
  }).formatToParts(date)
  const read = (type: string) => Number(parts.find(part => part.type === type)?.value)
  return [read('year'), read('month') - 1, read('day')]
}

/** Words such as "yesterday" and "last year" name calendar units, so a rounded number is not enough for them. */
function matchesCalendar({ value, unit }: RelativeTimeUnitSelection, target: Date, reference: Date, timeZone: string | undefined): boolean {
  const [year, month, day] = calendarDay(target, timeZone)
  const [nowYear, nowMonth, nowDay] = calendarDay(reference, timeZone)
  if (unit === 'year') return year - nowYear === value
  if (unit === 'month') return (year - nowYear) * 12 + month - nowMonth === value
  return Math.round((Date.UTC(year, month, day) - Date.UTC(nowYear, nowMonth, nowDay)) / DAY) === value
}

/** Format a timestamp into a locale-aware relative string and an exact date string. */
export function formatRelativeTime(
  value: TimestampInput | null | undefined,
  options: RelativeTimeFormatOptions = {},
): RelativeTimeSnapshot {
  const invalidLabel = options.invalidLabel ?? (options.i18n ?? englishI18n).t('relativeTime.invalid', 'Invalid date')
  const target = parseTimestamp(value)
  const reference = options.now !== undefined ? parseTimestamp(options.now) : new Date()
  if (!target || !reference) {
    return { valid: false, iso: target?.toISOString() ?? '', relative: invalidLabel, exact: invalidLabel, nextUpdateMs: null }
  }
  const selection = selectRelativeTimeUnit(target.getTime() - reference.getTime(), target, reference)
  const { unit } = selection
  let numeric = options.numeric ?? 'auto'
  let nextUpdateMs = selection.nextUpdateMs
  if (numeric === 'auto' && (unit === 'day' || unit === 'month' || unit === 'year')) {
    if (!matchesCalendar(selection, target, reference, options.timeZone)) numeric = 'always'
    // Every time zone starts a new day on a quarter of an hour.
    const quarter = 15 * MINUTE
    nextUpdateMs = Math.min(nextUpdateMs ?? quarter, quarter - reference.getTime() % quarter)
  }
  return {
    valid: true,
    iso: target.toISOString(),
    relative: getRelativeFormatter(pageLocale(options.locale, options.i18n) || DEFAULT_LOCALE, options.styleFormat ?? 'long', numeric).format(selection.value, unit),
    exact: getDateFormatter(options).format(target),
    nextUpdateMs,
  }
}

/**
 * What the server and the first browser render show. Both clocks and time zones differ, so without `now` this is the
 * exact date, in UTC unless a time zone is set. The controller replaces it as soon as it connects.
 */
export function initialRelativeTime(
  value: TimestampInput | null | undefined,
  options: RelativeTimeFormatOptions = {},
): RelativeTimeSnapshot {
  const target = parseTimestamp(value)
  if (!target) return formatRelativeTime(value, options)
  const exact = options.timeZone
    ? getDateFormatter(options).format(target)
    : `${getDateFormatter(options, 'UTC').format(target)} UTC`
  if (options.now !== undefined) return { ...formatRelativeTime(value, { ...options, timeZone: options.timeZone ?? 'UTC' }), exact }
  return { valid: true, iso: target.toISOString(), relative: exact, exact, nextUpdateMs: null }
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
    if (document.visibilityState === 'visible' && this.callbacks.getOptions().live !== false) this.sync()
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
