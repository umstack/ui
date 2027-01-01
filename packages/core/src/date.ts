import {
  CalendarDate, createCalendar, DateFormatter, getDayOfWeek, getLocalTimeZone, parseDate, parseDateTime,
  parseZonedDateTime, toCalendar, toCalendarDate, today,
} from '@internationalized/date'
import type { CalendarIdentifier, DateValue } from '@internationalized/date'
import type { I18nContextValue } from './i18n/context.js'

export type { CalendarIdentifier, DateValue, DayOfWeek } from '@internationalized/date'

export interface YearMonth {
  year: number
  month: number
}

export interface IsoWeek {
  isoYear: number
  week: number
  value: string
}

export interface DateConstraints {
  min?: string
  max?: string
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  unavailableDates?: readonly string[]
  isDateUnavailable?: (value: string) => boolean
}

let gregorianCalendar: ReturnType<typeof createCalendar> | undefined
const gregorian = () => (gregorianCalendar ??= createCalendar('gregory'))
const pad = (value: number, width: number) => String(value).padStart(width, '0')

/** ISO dates, local date-times, and date-times with an explicit IANA zone. */
export function parseDateValue(value?: string | null): DateValue | undefined {
  if (!value) return
  try {
    if (value.includes('[')) return parseZonedDateTime(value)
    if (value.includes('T')) return parseDateTime(value)
    return parseDate(value)
  } catch { return }
}

let systemLocale: string | undefined

/** Asking Intl is slow, and one calendar needs the answer many times. It is kept for the current job only, as the user can change it. */
function readSystemLocale(): string {
  if (systemLocale === undefined) {
    systemLocale = new Intl.DateTimeFormat().resolvedOptions().locale
    void Promise.resolve().then(() => { systemLocale = undefined })
  }
  return systemLocale
}

export function dateLocale(locale?: string) { return locale || readSystemLocale() }
export function dateCalendar(locale?: string, calendar?: CalendarIdentifier) {
  const identifier = calendar ?? new DateFormatter(dateLocale(locale)).resolvedOptions().calendar as CalendarIdentifier
  return createCalendar(identifier)
}
export function calendarDate(value?: string | null, locale?: string, calendar?: CalendarIdentifier): CalendarDate | undefined {
  const date = parseDateValue(value)
  return date ? toCalendar(toCalendarDate(date), dateCalendar(locale, calendar)) : undefined
}
export function currentDate(locale?: string, calendar?: CalendarIdentifier): CalendarDate {
  return toCalendar(today(getLocalTimeZone()), dateCalendar(locale, calendar))
}
export function formatCalendarDate(date: CalendarDate, locale: string, options: Intl.DateTimeFormatOptions): string {
  return new DateFormatter(locale, { ...options, calendar: date.calendar.identifier, timeZone: 'UTC' }).format(date.toDate('UTC'))
}

/** Parses, deduplicates, and chronologically sorts plain ISO calendar dates (`YYYY-MM-DD`). */
export function normalizeDateList(values?: readonly string[]): string[] {
  if (!values?.length) return []
  const byIso = new Map<string, CalendarDate>()
  for (const raw of values) {
    const parsed = parseDateValue(raw)
    if (!parsed) continue
    const plain = toCalendar(toCalendarDate(parsed), gregorian())
    const iso = plain.toString()
    if (!byIso.has(iso)) byIso.set(iso, plain)
  }
  return [...byIso.entries()].sort(([, a], [, b]) => a.compare(b)).map(([iso]) => iso)
}

/** Parses an ISO year-month (`YYYY-MM`) or extracts it from a full ISO date (`YYYY-MM-DD`). */
export function parseYearMonth(value?: string | null): YearMonth | undefined {
  if (!value) return
  const trimmed = value.trim()
  const match = /^(\d{4})-(\d{2})$/.exec(trimmed)
  if (match) {
    const year = Number(match[1])
    const month = Number(match[2])
    if (year >= 1 && year <= 9999 && month >= 1 && month <= 12) return { year, month }
    return
  }
  const date = parseDateValue(trimmed)
  if (!date) return
  const plain = toCalendar(toCalendarDate(date), gregorian())
  return { year: plain.year, month: plain.month }
}

/** Formats a Gregorian year and 1-based month as `YYYY-MM`. */
export function formatYearMonth(year: number, month: number): string {
  return `${pad(year, 4)}-${pad(month, 2)}`
}

export function compareYearMonth(a?: string | null, b?: string | null): number | undefined {
  const pa = parseYearMonth(a)
  const pb = parseYearMonth(b)
  if (!pa || !pb) return
  if (pa.year !== pb.year) return pa.year < pb.year ? -1 : 1
  if (pa.month !== pb.month) return pa.month < pb.month ? -1 : 1
  return 0
}

export function addYearMonths(value: string, delta: number): string | undefined {
  const parsed = parseYearMonth(value)
  if (!parsed || !Number.isInteger(delta)) return
  const total = parsed.year * 12 + (parsed.month - 1) + delta
  if (total < 12) return
  const year = Math.floor(total / 12)
  const month = (total % 12) + 1
  if (year < 1 || year > 9999) return
  return formatYearMonth(year, month)
}

/** Plain Gregorian ISO day-of-week index: `0` = Monday through `6` = Sunday. */
export function isoWeekdayIndex(date: CalendarDate): number {
  const plain = toCalendar(date, gregorian())
  return getDayOfWeek(plain, 'en-US', 'mon')
}

/** Converts a plain calendar date or ISO date string to its ISO 8601 week (`YYYY-Www`). */
export function dateToIsoWeek(value: CalendarDate | string): IsoWeek | undefined {
  const date = typeof value === 'string' ? parseDateValue(value) : value
  if (!date) return
  const plain = toCalendar(toCalendarDate(date), gregorian())
  const dow = getDayOfWeek(plain, 'en-US', 'mon')
  const monday = plain.subtract({ days: dow })
  const thursday = monday.add({ days: 3 })
  const isoYear = thursday.year
  const jan4 = new CalendarDate(isoYear, 1, 4)
  const week1Monday = jan4.subtract({ days: getDayOfWeek(jan4, 'en-US', 'mon') })
  const cal = gregorian()
  const diffDays = cal.toJulianDay(monday) - cal.toJulianDay(week1Monday)
  const week = Math.floor(diffDays / 7) + 1
  return { isoYear, week, value: formatIsoWeek(isoYear, week) }
}

/** Number of ISO 8601 weeks in the given Gregorian ISO year (52 or 53). */
export function isoWeeksInYear(isoYear: number): 52 | 53 {
  // December 28 is always in the final ISO week of its year.
  return dateToIsoWeek(new CalendarDate(isoYear, 12, 28))!.week === 53 ? 53 : 52
}

/** Formats an ISO week year and 1-based week number as `YYYY-Www`. */
export function formatIsoWeek(isoYear: number, week: number): string {
  return `${pad(isoYear, 4)}-W${pad(week, 2)}`
}

/** Parses an ISO 8601 week (`YYYY-Www`) or converts an ISO date (`YYYY-MM-DD`) to its ISO week. */
export function parseIsoWeek(value?: string | null): IsoWeek | undefined {
  if (!value) return
  const trimmed = value.trim()
  const match = /^(\d{4})-W(\d{2})$/.exec(trimmed)
  if (match) {
    const isoYear = Number(match[1])
    const week = Number(match[2])
    if (isoYear < 1 || isoYear > 9999 || week < 1 || week > isoWeeksInYear(isoYear)) return
    return { isoYear, week, value: formatIsoWeek(isoYear, week) }
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return dateToIsoWeek(trimmed)
  return
}

/** Monday (`CalendarDate`) of the given ISO 8601 week. */
export function isoWeekStart(isoYear: number, week: number): CalendarDate | undefined {
  if (!Number.isInteger(isoYear) || !Number.isInteger(week) || isoYear < 1 || isoYear > 9999) return
  if (week < 1 || week > isoWeeksInYear(isoYear)) return
  const jan4 = new CalendarDate(isoYear, 1, 4)
  const week1Monday = jan4.subtract({ days: getDayOfWeek(jan4, 'en-US', 'mon') })
  return week1Monday.add({ days: (week - 1) * 7 })
}

/** All 7 Gregorian dates (Monday through Sunday) of the given ISO 8601 week. */
export function isoWeekDates(isoYear: number, week: number): CalendarDate[] {
  const start = isoWeekStart(isoYear, week)
  if (!start) return []
  return Array.from({ length: 7 }, (_, index) => start.add({ days: index }))
}

export function compareIsoWeeks(a?: string | null, b?: string | null): number | undefined {
  const pa = parseIsoWeek(a)
  const pb = parseIsoWeek(b)
  if (!pa || !pb) return
  if (pa.isoYear !== pb.isoYear) return pa.isoYear < pb.isoYear ? -1 : 1
  if (pa.week !== pb.week) return pa.week < pb.week ? -1 : 1
  return 0
}

export function addIsoWeeks(value: string, delta: number): string | undefined {
  const parsed = parseIsoWeek(value)
  if (!parsed || !Number.isInteger(delta)) return
  const start = isoWeekStart(parsed.isoYear, parsed.week)
  if (!start) return
  return dateToIsoWeek(start.add({ days: delta * 7 }))?.value
}

export function dateValidation(value: string, options: DateConstraints, i18n?: I18nContextValue): string {
  if (options.disabled || options.readOnly) return ''
  const t = (key: 'date.required' | 'date.invalid' | 'date.min' | 'date.max' | 'date.unavailable', fallback: string, params?: Record<string, string>) =>
    i18n ? i18n.t(key, fallback, params) : fallback.replace(/\{(\w+)\}/g, (_, k: string) => params?.[k] ?? '')
  if (!value) return options.required ? t('date.required', 'Please select a date.') : ''
  const parsed = parseDateValue(value)
  if (!parsed) return t('date.invalid', 'This date is incomplete or does not exist. Enter a full date.')
  const min = parseDateValue(options.min)
  const max = parseDateValue(options.max)
  if (min && ('hour' in min ? parsed.compare(min) : toCalendarDate(parsed).compare(min)) < 0) {
    return t('date.min', 'Date must be on or after {min}.', { min: options.min ?? '' })
  }
  if (max && ('hour' in max ? parsed.compare(max) : toCalendarDate(parsed).compare(max)) > 0) {
    return t('date.max', 'Date must be on or before {max}.', { max: options.max ?? '' })
  }
  const day = toCalendarDate(parsed).toString()
  if (options.unavailableDates?.includes(day) || options.isDateUnavailable?.(day)) {
    return t('date.unavailable', 'This date is unavailable. Choose another date.')
  }
  return ''
}
