import { CalendarDate, DateFormatter, parseDate } from '@internationalized/date'
import { currentDate, dateLocale } from './date.js'
import { getRelativeTimeFormatter, toAsciiDigit } from './i18n/formatters.js'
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
   * has already passed before `referenceDate`; 29 February goes to the next leap year.
   * Defaults to `false` (uses the reference year, and 29 February exists only in a leap year).
   */
  preferFuture?: boolean
}

/* Plain objects, not maps: bundlers can drop them from applications that never read a date phrase. */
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
  // Ukrainian (nominative, accusative, genitive, short), without the apostrophe
  понеділок: 1, понеділка: 1, пн: 1,
  вівторок: 2, вівторка: 2, вт: 2,
  середа: 3, середу: 3, середи: 3, ср: 3,
  четвер: 4, четверга: 4, чт: 4,
  пятниця: 5, пятницю: 5, пятниці: 5, пт: 5,
  субота: 6, суботу: 6, суботи: 6, сб: 6,
  неділя: 7, неділю: 7, неділі: 7, нд: 7,
  // English
  monday: 1, mon: 1,
  tuesday: 2, tue: 2, tues: 2,
  wednesday: 3, wed: 3,
  thursday: 4, thu: 4, thur: 4, thurs: 4,
  friday: 5, fri: 5,
  saturday: 6, sat: 6,
  sunday: 7, sun: 7,
  // Polish & German
  poniedziałek: 1, montag: 1,
  wtorek: 2, dienstag: 2,
  środa: 3, środę: 3, mittwoch: 3,
  czwartek: 4, donnerstag: 4,
  piątek: 5, freitag: 5,
  sobota: 6, sobotę: 6, samstag: 6, sonnabend: 6,
  niedziela: 7, niedzielę: 7, sonntag: 7,
}

/** Short names that formatted Polish and German dates start with. Alone they are ordinary words, so they only count before a date. */
const shortWeekdays = [
  'pon', 'wt', 'śr', 'czw', 'pt', 'sob', 'niedz',
  'mo', 'di', 'mi', 'do', 'fr', 'sa', 'so',
]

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

/** Own keys only: "constructor" is not a date. */
function lookup<T>(table: Readonly<Record<string, T>>, word: string): T | undefined {
  return Object.hasOwn(table, word) ? table[word] : undefined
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
  if (!preferFuture) return makeCalendarDate(ref.year, month, day)
  // 29 February can be up to eight years away.
  for (let year = ref.year; year <= ref.year + 8; year++) {
    const candidate = makeCalendarDate(year, month, day)
    if (candidate && candidate.compare(ref) >= 0) return candidate
  }
  return undefined
}

function resolveDate(year: string | undefined, month: number, day: number, ref: CalendarDate, preferFuture: boolean): CalendarDate | undefined {
  return year ? makeCalendarDate(Number(year), month, day) : resolveYearlessDate(month, day, ref, preferFuture)
}

function normalizeInput(raw: string): string {
  return normalizeApostrophes(raw.normalize('NFC').trim().toLocaleLowerCase('uk'), '')
    .replace(/\s+/g, ' ')
}

type OffsetUnit = 'days' | 'weeks' | 'months' | 'years'

const offsetUnits: Readonly<Record<string, OffsetUnit>> = {
  день: 'days', дні: 'days', днів: 'days', day: 'days', days: 'days',
  тиждень: 'weeks', тижні: 'weeks', тижнів: 'weeks', week: 'weeks', weeks: 'weeks',
  місяць: 'months', місяці: 'months', місяців: 'months', month: 'months', months: 'months',
  рік: 'years', роки: 'years', років: 'years', year: 'years', years: 'years',
}

function shift(ref: CalendarDate, amount: string | undefined, unitWord: string, direction: 1 | -1): CalendarDate | undefined {
  const unit = lookup(offsetUnits, unitWord)
  if (!unit) return undefined
  const count = amount === undefined || /^an?$/.test(amount) ? 1 : Number(amount)
  if (count > 10_000) return undefined
  const date = ref.add({ [unit]: count * direction })
  // The calendar stops at the year 9999 and continues before the year 1. Neither is what was typed.
  return date.era === 'AD' && date.year < 9999 ? date : undefined
}

function matchRelativeOffset(text: string, ref: CalendarDate): CalendarDate | undefined {
  // "через 3 дні", "через тиждень", "in 3 days", "in a week"
  const future = /^через (?:(\d+) )?([а-яії]+)$/.exec(text) ?? /^in (an?|\d+) ([a-z]+)$/.exec(text)
  if (future) return shift(ref, future[1], future[2]!, 1)
  // "3 дні тому", "тиждень тому", "3 days ago", "a week ago"
  const past = /^(?:(\d+) )?([а-яії]+) тому$/.exec(text) ?? /^(an?|\d+) ([a-z]+) ago$/.exec(text)
  return past ? shift(ref, past[1], past[2]!, -1) : undefined
}

function matchWeekday(text: string, ref: CalendarDate): CalendarDate | undefined {
  // "п’ятниця", "у п’ятницю", "наступного понеділка", "у наступний понеділок", "on Friday", "next Friday"
  const match = /^(?:(?:у|в|on) )?(?:(next|last|this|наступн|минул|ц)(?:ий|ого|а|у|ої|ей|ього|я|ю|ієї)? )?(\p{L}+)$/u.exec(text)
  const target = match ? lookup(weekdays, match[2]!) : undefined
  if (!match || target === undefined) return undefined

  const modifier = match[1]
  const ahead = (target - isoWeekday(ref) + 7) % 7
  if (modifier === 'last' || modifier === 'минул') return ref.subtract({ days: 7 - ahead })
  // On a Friday, "this Friday" is today; "Friday" and "next Friday" are in a week.
  if (modifier === 'this' || modifier === 'ц') return ref.add({ days: ahead })
  return ref.add({ days: ahead || 7 })
}

/** "15 січня", "15-го січня", "15 січня 2027 року", "15th January 2027", "15. Januar 2027" */
const dayFirstPattern = /^(\d{1,2})(?:-?го|st|nd|rd|th|\.)? (\p{L}+)\.?(?:,? (\d{4})(?: ?(?:р\.?|року|r\.?|roku))?)?$/u
/** "January 15", "Jan 15, 2027", "січень 15" */
const monthFirstPattern = /^(\p{L}+)\.? (\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4})(?: ?(?:р\.?|року|r\.?|roku))?)?$/u

function matchNamedMonth(text: string, ref: CalendarDate, preferFuture: boolean): CalendarDate | undefined {
  const dayFirst = dayFirstPattern.exec(text)
  const monthFirst = dayFirst ? null : monthFirstPattern.exec(text)
  const [day, name, year] = dayFirst
    ? [dayFirst[1], dayFirst[2], dayFirst[3]]
    : [monthFirst?.[2], monthFirst?.[1], monthFirst?.[3]]
  const month = name === undefined ? undefined : lookup(months, name)
  return month === undefined ? undefined : resolveDate(year, month, Number(day), ref, preferFuture)
}

/** Whether the locale writes the month before the day, as in 1/15/2027. */
function isMonthFirst(locale: string): boolean {
  const parts = new DateFormatter(locale, { month: 'numeric', day: 'numeric', calendar: 'gregory' })
    .formatToParts(new Date(0)).map(part => part.type)
  return parts.indexOf('month') < parts.indexOf('day')
}

function matchNumeric(text: string, ref: CalendarDate, locale: string, preferFuture: boolean): CalendarDate | undefined {
  // ISO YYYY-MM-DD
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text)
  if (iso) return makeCalendarDate(Number(iso[1]), Number(iso[2]), Number(iso[3]))
  // DD.MM.YYYY or DD.MM, in every locale
  const dotted = /^(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?$/.exec(text)
  if (dotted) return resolveDate(dotted[3], Number(dotted[2]), Number(dotted[1]), ref, preferFuture)
  // MM/DD/YYYY or DD/MM/YYYY by locale. The other order counts only when a number is too large for a month.
  const slashed = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(text)
  if (!slashed) return undefined
  const first = Number(slashed[1])
  const second = Number(slashed[2])
  const monthFirst = second > 12 || (first <= 12 && isMonthFirst(locale))
  return resolveDate(slashed[3], monthFirst ? first : second, monthFirst ? second : first, ref, preferFuture)
}

/** Formatted dates start with a weekday: "чт, 15 січня". It is not compared, because an edit of the day leaves it behind. */
function withoutWeekday(text: string): string {
  const match = /^(\p{L}+)(?:\.,|[.,])? (?=.*\d)/u.exec(text)
  const known = match && (lookup(weekdays, match[1]!) !== undefined || shortWeekdays.includes(match[1]!))
  return known ? text.slice(match[0].length) : text
}

/** Without accents, vowel signs and invisible direction marks, and with the digits 0-9: "١٥ يناير" becomes "15 يناير". */
function foldNames(text: string): string {
  return normalizeInput(text.normalize('NFD').replace(/[\p{M}\p{Cf}]/gu, '').replace(/[^\P{Nd}\d]/gu, toAsciiDigit))
}

interface LocaleNames {
  /** Offset in days by name, such as "demain". */
  days: Map<string, number>
  weekdays: Map<string, number>
  months: Map<string, number>
  /** Words that the language writes inside a date, such as "de". */
  joiners: Set<string>
}

const namesCache = new Map<string, LocaleNames>()

/** The names that the browser itself writes in this language, so a language needs no table here. */
function namesOf(locale: string): LocaleNames {
  const cached = namesCache.get(locale)
  if (cached) return cached
  const names: LocaleNames = { days: new Map(), weekdays: new Map(), months: new Map(), joiners: new Set() }
  const relative = getRelativeTimeFormatter(locale, { numeric: 'auto' })
  for (const days of [-2, -1, 0, 1, 2]) {
    const name = foldNames(relative.format(days, 'day'))
    if (!/\d/.test(name)) names.days.set(name, days)
  }
  const inDate = getFormatter(locale)
  const alone = (options: Intl.DateTimeFormatOptions) => new DateFormatter(locale, { ...options, calendar: 'gregory', timeZone: 'UTC' })
  const monthFormats = [alone({ month: 'long' }), alone({ month: 'short' })]
  const weekdayFormats = [alone({ weekday: 'long' }), alone({ weekday: 'short' })]
  const add = (table: Map<string, number>, name: string, value: number) => {
    const key = foldNames(name).replace(/\.$/, '')
    if (/^\p{L}/u.test(key) && !table.has(key)) table.set(key, value)
  }
  for (let month = 1; month <= 12; month++) {
    const date = new Date(Date.UTC(2024, month - 1, month))
    for (const part of inDate.formatToParts(date)) {
      if (part.type === 'month') add(names.months, part.value, month)
      if (part.type === 'literal') for (const word of foldNames(part.value).match(/\p{L}+/gu) ?? []) names.joiners.add(word)
    }
    for (const format of monthFormats) add(names.months, format.format(date), month)
  }
  for (let day = 1; day <= 7; day++) {
    // 1 January 2024 is a Monday.
    for (const format of weekdayFormats) add(names.weekdays, format.format(new Date(Date.UTC(2024, 0, day))), day)
  }
  if (namesCache.size >= 32) namesCache.clear()
  namesCache.set(locale, names)
  return names
}

/** Takes the first name of the table out of the text. A name can have several words, so the longest one goes first. */
function takeName(text: string, table: Map<string, number>, mark: string): [text: string, value: number | undefined] {
  const words = ` ${text.replace(/[^\p{L}\p{N}#]+/gu, ' ')} `
  const name = [...table.keys()].filter(key => words.includes(` ${key} `)).sort((a, b) => b.length - a.length)[0]
  return name === undefined ? [text, undefined] : [words.replace(` ${name} `, ` ${mark} `).trim(), table.get(name)]
}

/** Dates in the words of any other language: "demain", "lundi", "15 de enero de 2027", "١٥ يناير". */
function matchLocaleNames(input: string, locale: string, ref: CalendarDate, preferFuture: boolean): [CalendarDate, NaturalDateKind] | undefined {
  const names = namesOf(locale)
  const text = foldNames(input)
  const days = names.days.get(text)
  if (days !== undefined) return [ref.add({ days }), 'relative']
  const weekday = names.weekdays.get(text)
  if (weekday !== undefined) return [ref.add({ days: (weekday - isoWeekday(ref) + 7) % 7 || 7 }), 'weekday']

  const [rest, month] = takeName(text, names.months, '#')
  if (month === undefined) return undefined
  const plain = takeName(rest, names.weekdays, '')[0].split(' ').filter(word => word && !names.joiners.has(word)).join(' ')
  const parts = /^(\d{1,2}) #(?: (\d{4}))?$/.exec(plain) ?? /^# (\d{1,2})(?: (\d{4}))?$/.exec(plain)
  const yearFirst = parts ? null : /^(\d{4}) # (\d{1,2})$/.exec(plain)
  const [day, year] = parts ? [parts[1], parts[2]] : [yearFirst?.[2], yearFirst?.[1]]
  const date = day === undefined ? undefined : resolveDate(year, month, Number(day), ref, preferFuture)
  return date && [date, 'named-month']
}

/**
 * Parses natural-language and numeric date expressions in Ukrainian and English
 * (such as `"завтра"`, `"наступного понеділка"`, `"15 січня"`, `"tomorrow"`, `"in 3 days"`, `"2026-01-15"`),
 * and days, weekdays and dates with a month name in Polish and German and in the language of `locale`.
 * It never guesses: a date that does not exist or a two-digit year is not recognized.
 * Returns the resolved ISO date and locale-formatted preview, or `undefined` if unrecognized or invalid.
 */
export function parseNaturalDate(input: string, options: ParseNaturalDateOptions = {}): NaturalDateMatch | undefined {
  const normalized = normalizeInput(input)
  if (!normalized) return undefined

  const locale = dateLocale(options.locale)
  const ref = resolveReference(options.referenceDate, locale)
  const preferFuture = options.preferFuture ?? false

  const found = (date: CalendarDate, kind: NaturalDateKind): NaturalDateMatch => {
    const iso = date.toString()
    return { iso, formatted: formatNaturalDate(iso, locale), kind }
  }

  const relativeDay = lookup(relativeDays, normalized)
  if (relativeDay !== undefined) return found(ref.add({ days: relativeDay }), 'relative')
  const offset = matchRelativeOffset(normalized, ref)
  if (offset) return found(offset, 'relative')
  const weekday = matchWeekday(normalized, ref)
  if (weekday) return found(weekday, 'weekday')
  const text = withoutWeekday(normalized)
  const named = matchNamedMonth(text, ref, preferFuture)
  if (named) return found(named, 'named-month')
  const numeric = matchNumeric(text, ref, locale, preferFuture)
  if (numeric) return found(numeric, 'numeric')
  const local = matchLocaleNames(input, locale, ref, preferFuture)
  return local && found(...local)
}
