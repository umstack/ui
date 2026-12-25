import { CalendarDate, DateFormatter, parseDate } from '@internationalized/date'
import { currentDate, dateLocale } from './date.js'
import { normalizeApostrophes } from './search-text.js'

export type NaturalDateKind = 'relative' | 'weekday' | 'named-month' | 'numeric'

export interface NaturalDateMatch {
  /** Canonical ISO calendar date (`YYYY-MM-DD`). */
  iso: string
  /** Locale-formatted human-readable date for preview and display. */
  formatted: string
  /** Category of the expression that matched. */
  kind: NaturalDateKind
}

export interface ParseNaturalDateOptions {
  /** Locale used for formatting the preview and resolving ambiguous numeric dates (`MM/DD` vs `DD/MM`). */
  locale?: string
  /** Reference "today" date in ISO `YYYY-MM-DD` format. Defaults to the current local calendar date. */
  referenceDate?: string
  /**
   * When a year is omitted (such as `"15 січня"` or `"Jan 15"`), roll to the next year if that date
   * has already passed before `referenceDate`. Defaults to `false` (uses the reference year).
   */
  preferFuture?: boolean
}

const relativeDays: Readonly<Record<string, number>> = {
  // Ukrainian
  сьогодні: 0,
  завтра: 1,
  післязавтра: 2,
  вчора: -1,
  учора: -1,
  позавчора: -2,
  // English
  today: 0,
  tomorrow: 1,
  tmr: 1,
  tmrw: 1,
  'day after tomorrow': 2,
  overmorrow: 2,
  yesterday: -1,
  'day before yesterday': -2,
  // Polish & German
  dzisiaj: 0,
  dziś: 0,
  dzis: 0,
  jutro: 1,
  pojutrze: 2,
  wczoraj: -1,
  przedwczoraj: -2,
  heute: 0,
  morgen: 1,
  übermorgen: 2,
  ubermorgen: 2,
  gestern: -1,
  vorgestern: -2,
}

/** ISO weekday: 1 = Monday ... 7 = Sunday. */
const weekdays: Readonly<Record<string, number>> = {
  // Ukrainian (nominative, accusative, short)
  понеділок: 1, пн: 1,
  вівторок: 2, вт: 2,
  середа: 3, середу: 3, ср: 3,
  четвер: 4, чт: 4,
  пятниця: 5, пятницю: 5, пт: 5,
  субота: 6, суботу: 6, сб: 6,
  неділя: 7, неділю: 7, нд: 7,
  // English
  monday: 1, mon: 1,
  tuesday: 2, tue: 2, tues: 2,
  wednesday: 3, wed: 3,
  thursday: 4, thu: 4, thur: 4, thurs: 4,
  friday: 5, fri: 5,
  saturday: 6, sat: 6,
  sunday: 7, sun: 7,
}

const months: Readonly<Record<string, number>> = {
  // Ukrainian (nominative, genitive, short)
  січень: 1, січня: 1, січ: 1,
  лютий: 2, лютого: 2, лют: 2,
  березень: 3, березня: 3, бер: 3,
  квітень: 4, квітня: 4, квіт: 4, кві: 4,
  травень: 5, травня: 5, трав: 5, тра: 5,
  червень: 6, червня: 6, черв: 6, чер: 6,
  липень: 7, липня: 7, лип: 7,
  серпень: 8, серпня: 8, серп: 8, сер: 8,
  вересень: 9, вересня: 9, вер: 9,
  жовтень: 10, жовтня: 10, жовт: 10, жов: 10,
  листопад: 11, листопада: 11, лист: 11, лис: 11,
  грудень: 12, грудня: 12, груд: 12, гру: 12,
  // English
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3, mar: 3,
  april: 4, apr: 4,
  may: 5,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12,
  // Polish & German
  styczeń: 1, stycznia: 1, januar: 1,
  luty: 2, lutego: 2, februar: 2,
  marzec: 3, marca: 3, märz: 3, marz: 3,
  kwiecień: 4, kwietnia: 4,
  maj: 5, maja: 5, mai: 5,
  czerwiec: 6, czerwca: 6, juni: 6,
  lipiec: 7, lipca: 7, juli: 7,
  sierpień: 8, sierpnia: 8,
  wrzesień: 9, września: 9,
  październik: 10, października: 10, oktober: 10,
  listopad: 11, listopada: 11,
  grudzień: 12, grudnia: 12, dezember: 12,
}

const formatterCache = new Map<string, DateFormatter>()

function getFormatter(locale: string): DateFormatter {
  let formatter = formatterCache.get(locale)
  if (!formatter) {
    if (formatterCache.size >= 32) formatterCache.clear()
    formatter = new DateFormatter(locale, {
      weekday: 'short',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      calendar: 'gregory',
      timeZone: 'UTC',
    })
    formatterCache.set(locale, formatter)
  }
  return formatter
}

/** Formats an ISO `YYYY-MM-DD` date in the given locale using UTC to avoid timezone day shifts. */
export function formatNaturalDate(iso: string, locale?: string): string {
  try {
    const parsed = parseDate(iso)
    return getFormatter(dateLocale(locale)).format(parsed.toDate('UTC'))
  } catch {
    return iso
  }
}

function makeCalendarDate(year: number, month: number, day: number): CalendarDate | undefined {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return undefined
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return undefined
  try {
    const date = new CalendarDate(year, month, day)
    // Reject calendar rollovers such as 31 February or 31 April.
    if (date.year !== year || date.month !== month || date.day !== day) return undefined
    return date
  } catch {
    return undefined
  }
}

function resolveReference(referenceDate: string | undefined, locale: string): CalendarDate {
  if (referenceDate) {
    try {
      return parseDate(referenceDate)
    } catch {
      // Fall back to today when referenceDate is malformed.
    }
  }
  return currentDate(locale, 'gregory')
}

function isoWeekday(date: CalendarDate): number {
  const jsDay = date.toDate('UTC').getUTCDay()
  return jsDay === 0 ? 7 : jsDay
}

function resolveYearlessDate(month: number, day: number, ref: CalendarDate, preferFuture: boolean): CalendarDate | undefined {
  const candidate = makeCalendarDate(ref.year, month, day)
  if (!candidate) return undefined
  if (preferFuture && candidate.compare(ref) < 0) {
    return makeCalendarDate(ref.year + 1, month, day)
  }
  return candidate
}

function normalizeInput(raw: string): string {
  return normalizeApostrophes(raw.normalize('NFC').trim().toLocaleLowerCase('uk'), '')
    .replace(/\s+/g, ' ')
}

function matchRelativeOffset(text: string, ref: CalendarDate): CalendarDate | undefined {
  // Ukrainian: "через 3 дні", "через тиждень", "через 2 місяці", "через рік"
  const ukFuture = /^через\s+(?:(\d+)\s+)?(день|дні|днів|тиждень|тижні|тижнів|місяць|місяці|місяців|рік|роки|років)$/.exec(text)
  if (ukFuture) {
    const amount = ukFuture[1] ? Number(ukFuture[1]) : 1
    if (amount > 10_000) return undefined
    const unit = ukFuture[2]!
    if (unit.startsWith('д')) return ref.add({ days: amount })
    if (unit.startsWith('т')) return ref.add({ weeks: amount })
    if (unit.startsWith('м')) return ref.add({ months: amount })
    return ref.add({ years: amount })
  }
  // Ukrainian: "3 дні тому", "тиждень тому", "2 місяці тому"
  const ukPast = /^(?:(\d+)\s+)?(день|дні|днів|тиждень|тижні|тижнів|місяць|місяці|місяців|рік|роки|років)\s+тому$/.exec(text)
  if (ukPast) {
    const amount = ukPast[1] ? Number(ukPast[1]) : 1
    if (amount > 10_000) return undefined
    const unit = ukPast[2]!
    if (unit.startsWith('д')) return ref.subtract({ days: amount })
    if (unit.startsWith('т')) return ref.subtract({ weeks: amount })
    if (unit.startsWith('м')) return ref.subtract({ months: amount })
    return ref.subtract({ years: amount })
  }
  // English: "in 3 days", "in a week", "in 2 months", "in a year"
  const enFuture = /^in\s+(a|an|\d+)\s+(days?|weeks?|months?|years?)$/.exec(text)
  if (enFuture) {
    const amount = enFuture[1] === 'a' || enFuture[1] === 'an' ? 1 : Number(enFuture[1])
    if (amount > 10_000) return undefined
    const unit = enFuture[2]!
    if (unit.startsWith('day')) return ref.add({ days: amount })
    if (unit.startsWith('week')) return ref.add({ weeks: amount })
    if (unit.startsWith('month')) return ref.add({ months: amount })
    return ref.add({ years: amount })
  }
  // English: "3 days ago", "a week ago", "2 months ago"
  const enPast = /^(a|an|\d+)\s+(days?|weeks?|months?|years?)\s+ago$/.exec(text)
  if (enPast) {
    const amount = enPast[1] === 'a' || enPast[1] === 'an' ? 1 : Number(enPast[1])
    if (amount > 10_000) return undefined
    const unit = enPast[2]!
    if (unit.startsWith('day')) return ref.subtract({ days: amount })
    if (unit.startsWith('week')) return ref.subtract({ weeks: amount })
    if (unit.startsWith('month')) return ref.subtract({ months: amount })
    return ref.subtract({ years: amount })
  }
  return undefined
}

function matchWeekday(text: string, ref: CalendarDate): CalendarDate | undefined {
  const match = /^(?:(next|last|this|наступний|наступна|наступну|наступного|минулий|минула|минулу|минулого|у|в)\s+)?([a-zа-яєіїґ]+)$/.exec(text)
  if (!match) return undefined
  const modifier = match[1]
  const dayWord = match[2]!
  const target = weekdays[dayWord]
  if (target === undefined) return undefined

  const current = isoWeekday(ref)
  const isPast = modifier === 'last' || modifier?.startsWith('минул')
  const isStrictNext = modifier === 'next' || modifier?.startsWith('наступн')

  if (isPast) {
    const diff = ((current - target) + 7) % 7 || 7
    return ref.subtract({ days: diff })
  }
  if (isStrictNext) {
    const diff = ((target - current) + 7) % 7 || 7
    return ref.add({ days: diff })
  }
  // Bare weekday or "this/в/у": upcoming occurrence (today if same day for "this", else next).
  const diff = (target - current + 7) % 7
  return ref.add({ days: diff === 0 && modifier !== 'this' ? 7 : diff })
}

function matchNamedMonth(text: string, ref: CalendarDate, preferFuture: boolean): CalendarDate | undefined {
  // Day first: "15 січня", "15 січня 2027", "15 січня 2027 р.", "15th January 2027", "15. Januar 2027"
  const dayFirst = /^(\d{1,2})(?:st|nd|rd|th|\.)?\s+([a-zа-яєіїґąćęłńóśźżäöüß]+)\.?(?:,?\s+(\d{4})(?:\s*р\.?)?)?$/.exec(text)
  if (dayFirst) {
    const day = Number(dayFirst[1])
    const month = months[dayFirst[2]!]
    if (month !== undefined) {
      if (dayFirst[3]) return makeCalendarDate(Number(dayFirst[3]), month, day)
      return resolveYearlessDate(month, day, ref, preferFuture)
    }
  }
  // Month first: "January 15", "Jan 15, 2027", "січень 15"
  const monthFirst = /^([a-zа-яєіїґąćęłńóśźżäöüß]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4})(?:\s*р\.?)?)?$/.exec(text)
  if (monthFirst) {
    const month = months[monthFirst[1]!]
    const day = Number(monthFirst[2])
    if (month !== undefined) {
      if (monthFirst[3]) return makeCalendarDate(Number(monthFirst[3]), month, day)
      return resolveYearlessDate(month, day, ref, preferFuture)
    }
  }
  return undefined
}

function matchNumeric(text: string, ref: CalendarDate, locale: string, preferFuture: boolean): CalendarDate | undefined {
  // ISO YYYY-MM-DD
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text)
  if (iso) {
    return makeCalendarDate(Number(iso[1]), Number(iso[2]), Number(iso[3]))
  }
  // European / Ukrainian DD.MM.YYYY or DD.MM
  const dotted = /^(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?$/.exec(text)
  if (dotted) {
    const day = Number(dotted[1])
    const month = Number(dotted[2])
    return dotted[3]
      ? makeCalendarDate(Number(dotted[3]), month, day)
      : resolveYearlessDate(month, day, ref, preferFuture)
  }
  // Slashed MM/DD/YYYY (en-US) or DD/MM/YYYY
  const slashed = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(text)
  if (slashed) {
    const first = Number(slashed[1])
    const second = Number(slashed[2])
    const monthFirst = /^en-US\b/i.test(locale) && first <= 12
    const month = monthFirst ? first : second
    const day = monthFirst ? second : first
    return slashed[3]
      ? makeCalendarDate(Number(slashed[3]), month, day)
      : resolveYearlessDate(month, day, ref, preferFuture)
  }
  return undefined
}

/**
 * Parses natural-language and numeric date expressions in Ukrainian, English, Polish, and German
 * (such as `"завтра"`, `"вчора"`, `"15 січня"`, `"tomorrow"`, `"in 3 days"`, `"2026-01-15"`).
 * Returns the resolved ISO date and locale-formatted preview, or `undefined` if unrecognized or invalid.
 */
export function parseNaturalDate(input: string, options: ParseNaturalDateOptions = {}): NaturalDateMatch | undefined {
  const normalized = normalizeInput(input)
  if (!normalized) return undefined

  const locale = dateLocale(options.locale)
  const ref = resolveReference(options.referenceDate, locale)
  const preferFuture = options.preferFuture ?? false

  const relativeOffset = relativeDays[normalized]
  if (relativeOffset !== undefined) {
    const date = ref.add({ days: relativeOffset })
    const iso = date.toString()
    return { iso, formatted: formatNaturalDate(iso, locale), kind: 'relative' }
  }

  const offsetDate = matchRelativeOffset(normalized, ref)
  if (offsetDate) {
    const iso = offsetDate.toString()
    return { iso, formatted: formatNaturalDate(iso, locale), kind: 'relative' }
  }

  const weekdayDate = matchWeekday(normalized, ref)
  if (weekdayDate) {
    const iso = weekdayDate.toString()
    return { iso, formatted: formatNaturalDate(iso, locale), kind: 'weekday' }
  }

  const namedDate = matchNamedMonth(normalized, ref, preferFuture)
  if (namedDate) {
    const iso = namedDate.toString()
    return { iso, formatted: formatNaturalDate(iso, locale), kind: 'named-month' }
  }

  const numericDate = matchNumeric(normalized, ref, locale, preferFuture)
  if (numericDate) {
    const iso = numericDate.toString()
    return { iso, formatted: formatNaturalDate(iso, locale), kind: 'numeric' }
  }

  return undefined
}
