import { CalendarDate, DateFormatter, startOfWeek, toCalendar, toCalendarDate } from '@internationalized/date'
import type { DayOfWeek } from '@internationalized/date'
import { mergeAriaIds } from './a11y.js'
import { currentDate, dateLocale, isoWeekdayIndex, parseDateValue } from './date.js'
import { connectFieldLifecycle, redirectProxyFocus, setFieldError } from './field-lifecycle.js'
import { defaultI18nContext } from './i18n/context.js'
import type { I18nContextValue } from './i18n/context.js'
import { getListFormatter } from './i18n/formatters.js'
import type { ValidationBehavior } from './types.js'

export type RepeatFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
export type RepeatWeekday = 'MO' | 'TU' | 'WE' | 'TH' | 'FR' | 'SA' | 'SU'
export type RepeatEndMode = 'never' | 'until' | 'count'
export type RepeatMonthlyMode = 'monthday' | 'weekday'
export type RepeatOrdinal = 1 | 2 | 3 | 4 | -1

export const REPEAT_WEEKDAYS: readonly RepeatWeekday[] = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
const WEEKDAY_ORDER: Record<RepeatWeekday, number> = { MO: 0, TU: 1, WE: 2, TH: 3, FR: 4, SA: 5, SU: 6 }
const MAX_INTERVAL = 999
const MAX_COUNT = 9999
let cachedReferenceMonday: CalendarDate | undefined
const referenceMonday = () => (cachedReferenceMonday ??= new CalendarDate(2026, 1, 5))

export interface RepeatRuleSpec {
  freq: RepeatFrequency
  interval: number
  /** Active weekdays when `freq === 'WEEKLY'`. */
  byDay?: RepeatWeekday[]
  /** Monthly selection mode: fixed day of month (`BYMONTHDAY`) or nth weekday (`BYDAY=2MO`). */
  monthlyMode?: RepeatMonthlyMode
  /** Ordinal (`1..4` or `-1` for last) when `freq === 'MONTHLY'` and `monthlyMode === 'weekday'`. */
  monthlyOrdinal?: RepeatOrdinal
  /** Weekday when `freq === 'MONTHLY'` and `monthlyMode === 'weekday'`. */
  monthlyWeekday?: RepeatWeekday
  /** Day of month (`1..31` or `-1` for last day) for `MONTHLY` / `YEARLY`. */
  byMonthDay?: number
  /** Month of year (`1..12`) for `YEARLY`. */
  byMonth?: number
  endMode: RepeatEndMode
  /** Last possible date (`YYYY-MM-DD`, included) when `endMode === 'until'`. */
  until?: string
  /** Time part of `UNTIL` as written, such as `T235959Z`. Kept so an edit does not lose it; dates ignore it. */
  untilTime?: string
  /** Occurrence count (`>= 1`) when `endMode === 'count'`. */
  count?: number
  /** `WKST`: the day a week starts on, which decides the skipped weeks when `interval > 1`. Monday when absent. */
  weekStart?: RepeatWeekday
}

/**
 * What an RRULE string is for this module:
 * - `empty`: no rule;
 * - `ok`: a rule that `spec` describes completely;
 * - `unsupported`: a well-formed RFC 5545 rule with parts `RepeatRuleSpec` cannot hold. Keep the text;
 * - `invalid`: not a valid rule.
 */
export type RepeatRuleReading =
  | { kind: 'ok'; spec: RepeatRuleSpec }
  | { kind: 'empty' | 'unsupported' | 'invalid'; spec?: undefined }

/** Every string the repeat rule field adds. Replace them to translate the control. */
export interface RepeatRuleLabels {
  field: string
  frequency: string
  interval: string
  weekdays: string
  monthlyMode: string
  monthlyByDay: string
  monthlyByWeekday: string
  dayOfMonth: string
  lastDay: string
  ordinal: string
  weekday: string
  month: string
  ends: string
  endNever: string
  endUntil: string
  endCount: string
  untilDate: string
  occurrences: string
  previewHeading: string
  previewEmpty: string
  unavailableBadge: string
  freqDaily: string
  freqWeekly: string
  freqMonthly: string
  freqYearly: string
  /** Frequency option of a field without a rule. */
  freqNone: string
  /** Frequency option shown while the value is a rule the field cannot edit. */
  freqCustom: string
  /** Shown before the text of a rule the field cannot edit. */
  unsupported: string
  ordinalFirst: string
  ordinalSecond: string
  ordinalThird: string
  ordinalFourth: string
  ordinalLast: string
  required: string
  invalid: string
  untilBeforeStart: string
  untilOutOfRange: string
  untilRequired: string
  countInvalid: string
  intervalInvalid: string
  weekdaysRequired: string
}

export interface RepeatRuleOptions {
  /** Controlled RFC 5545 RRULE string (e.g. `FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20261231`). */
  value?: string
  defaultValue?: string
  /**
   * Plain ISO start date (`YYYY-MM-DD`) used for the preview and the default day and month. Without it the
   * field uses today, and only after it is connected, so server and client render the same markup.
   */
  startDate?: string
  /** Inclusive lower bound for `UNTIL` (`YYYY-MM-DD`). */
  min?: string
  /** Inclusive upper bound for `UNTIL` (`YYYY-MM-DD`). */
  max?: string
  unavailableDates?: readonly string[]
  isDateUnavailable?: (date: string) => boolean
  /** Number of upcoming dates to preview (default `5`). */
  previewCount?: number
  locale?: string
  firstDayOfWeek?: DayOfWeek
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  label?: string
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  description?: string
  errorMessage?: string
  validationBehavior?: ValidationBehavior
  labels?: Partial<RepeatRuleLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
  /** Writes the summary sentence instead of the language pack. */
  formatSentence?: (spec: RepeatRuleSpec, locale: string) => string
}

export interface RepeatRulePreviewItem {
  value: string
  text: string
  unavailable: boolean
}

export interface RepeatRuleWeekdayOption {
  code: RepeatWeekday
  short: string
  long: string
  selected: boolean
}

export interface RepeatRuleView {
  value: string
  /** True for a rule the field can edit. Otherwise only the frequency select is shown. */
  editable: boolean
  /** Value of the frequency select: `''` without a rule, `CUSTOM` for a rule the field cannot edit. */
  frequency: RepeatFrequency | '' | 'CUSTOM'
  spec: RepeatRuleSpec
  intervalText: string
  untilText: string
  countText: string
  /** Visible captions of the controls. */
  captions: RepeatRuleLabels
  sentence: string
  preview: RepeatRulePreviewItem[]
  previewHeading: string
  previewEmpty: string
  unavailableBadge: string
  groupLabel: string | undefined
  frequencyLabel: string
  intervalLabel: string
  weekdaysLabel: string
  monthlyModeLabel: string
  dayOfMonthLabel: string
  ordinalLabel: string
  weekdayLabel: string
  monthLabel: string
  endsLabel: string
  untilDateLabel: string
  occurrencesLabel: string
  frequencies: { value: RepeatFrequency | '' | 'CUSTOM'; label: string }[]
  weekdays: RepeatRuleWeekdayOption[]
  monthlyModes: { value: RepeatMonthlyMode; label: string }[]
  ordinals: { value: RepeatOrdinal; label: string }[]
  monthDays: { value: number; label: string }[]
  months: { value: number; label: string }[]
  endModes: { value: RepeatEndMode; label: string }[]
  minUntil: string | undefined
  maxUntil: string | undefined
  describedBy: string | undefined
  error: string
  errorId: string
  /** The control that has to change to fix `error`, when there is one. */
  errorField: string | undefined
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  status: string
}

export interface RepeatRuleBinding {
  onValueChange(value: string): void
  render(): void
}

const englishLabels: RepeatRuleLabels = {
  field: 'Repeat rule',
  frequency: 'Frequency',
  interval: 'Every',
  weekdays: 'Repeat on',
  monthlyMode: 'Monthly pattern',
  monthlyByDay: 'Day of month',
  monthlyByWeekday: 'Weekday of month',
  dayOfMonth: 'Day',
  lastDay: 'Last day',
  ordinal: 'Week of month',
  weekday: 'Weekday',
  month: 'Month',
  ends: 'Ends',
  endNever: 'Never',
  endUntil: 'Until date',
  endCount: 'After occurrences',
  untilDate: 'End date',
  occurrences: 'Occurrences',
  previewHeading: 'Next dates',
  previewEmpty: 'No upcoming dates match this rule.',
  unavailableBadge: 'Unavailable',
  freqDaily: 'Daily',
  freqWeekly: 'Weekly',
  freqMonthly: 'Monthly',
  freqYearly: 'Yearly',
  freqNone: 'Does not repeat',
  freqCustom: 'Custom rule',
  unsupported: 'This rule cannot be edited here and is kept as it is:',
  ordinalFirst: 'First',
  ordinalSecond: 'Second',
  ordinalThird: 'Third',
  ordinalFourth: 'Fourth',
  ordinalLast: 'Last',
  required: 'Enter a repeat rule.',
  invalid: 'Enter a valid repeat rule.',
  untilBeforeStart: 'End date must be on or after the start date.',
  untilOutOfRange: 'End date is outside the allowed range.',
  untilRequired: 'Enter an end date.',
  countInvalid: 'Enter the number of occurrences as a whole number from 1 to 9999.',
  intervalInvalid: 'Enter the interval as a whole number from 1 to 999.',
  weekdaysRequired: 'Select at least one weekday.',
}

const ukrainianLabels: RepeatRuleLabels = {
  field: 'Правило повторення',
  frequency: 'Частота',
  interval: 'Кожні',
  weekdays: 'Дні тижня',
  monthlyMode: 'Схема повторення',
  monthlyByDay: 'Число місяця',
  monthlyByWeekday: 'День тижня в місяці',
  dayOfMonth: 'Число',
  lastDay: 'Останній день',
  ordinal: 'Тиждень місяця',
  weekday: 'День тижня',
  month: 'Місяць',
  ends: 'Завершення',
  endNever: 'Ніколи',
  endUntil: 'До дати',
  endCount: 'Після кількості повторів',
  untilDate: 'Дата завершення',
  occurrences: 'Кількість повторів',
  previewHeading: 'Наступні дати',
  previewEmpty: 'Немає дат, що відповідають цьому правилу.',
  unavailableBadge: 'Недоступна',
  freqDaily: 'Щодня',
  freqWeekly: 'Щотижня',
  freqMonthly: 'Щомісяця',
  freqYearly: 'Щороку',
  freqNone: 'Не повторювати',
  freqCustom: 'Особливе правило',
  unsupported: 'Це правило не можна змінити тут, воно зберігається без змін:',
  ordinalFirst: 'Перший',
  ordinalSecond: 'Другий',
  ordinalThird: 'Третій',
  ordinalFourth: 'Четвертий',
  ordinalLast: 'Останній',
  required: 'Вкажіть правило повторення.',
  invalid: 'Вкажіть коректне правило повторення.',
  untilBeforeStart: 'Дата завершення має бути не раніше початкової дати.',
  untilOutOfRange: 'Дата завершення поза дозволеним діапазоном.',
  untilRequired: 'Вкажіть дату завершення.',
  countInvalid: 'Кількість повторів має бути цілим числом від 1 до 9999.',
  intervalInvalid: 'Інтервал має бути цілим числом від 1 до 999.',
  weekdaysRequired: 'Оберіть принаймні один день тижня.',
}

function isUkrainian(locale: string): boolean {
  return /^uk(-|$)/i.test(locale)
}

const isEnglish = (locale: string) => /^en(-|$)/i.test(locale)

function ukPlural(value: number, one: string, few: string, many: string): string {
  const mod10 = value % 10
  const mod100 = value % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

function parsePlainDate(value?: string | null): CalendarDate | undefined {
  const parsed = parseDateValue(value)
  return parsed ? toCalendar(toCalendarDate(parsed), referenceMonday().calendar) : undefined
}

function parseUntil(raw: string): { date: string; time: string | undefined } | undefined {
  const match = /^(\d{4})(\d{2})(\d{2})(T(?:[01]\d|2[0-3])[0-5]\d(?:[0-5]\d|60)Z?)?$/.exec(raw)
  const date = match && parsePlainDate(`${match[1]}-${match[2]}-${match[3]}`)
  return date ? { date: date.toString(), time: match[4] } : undefined
}

function sortWeekdays(days: readonly RepeatWeekday[]): RepeatWeekday[] {
  return [...new Set(days)].sort((a, b) => WEEKDAY_ORDER[a] - WEEKDAY_ORDER[b])
}

const isWeekday = (text: string): text is RepeatWeekday => Object.hasOwn(WEEKDAY_ORDER, text)
const isIntegerIn = (value: number | undefined, min: number, max: number) =>
  value !== undefined && Number.isInteger(value) && value >= min && value <= max

/** Comma-separated whole numbers, optionally signed, whose size is within the given limits. */
function readNumberList(raw: string, max: number, signed = true): number[] | undefined {
  const list = raw.split(',').map(item => (signed ? /^[+-]?\d{1,3}$/ : /^\d{1,3}$/).test(item) ? Number(item) : Number.NaN)
  return list.every(value => isIntegerIn(Math.abs(value), 1, max)) ? list : undefined
}

/** Reads an RFC 5545 RRULE and says whether `RepeatRuleSpec` can describe all of it. */
export function readRepeatRule(raw?: string | null): RepeatRuleReading {
  const text = (raw ?? '').trim().replace(/^RRULE:/i, '')
  if (!text) return { kind: 'empty' }
  const invalid: RepeatRuleReading = { kind: 'invalid' }
  const parts = new Map<string, string>()
  for (const token of text.split(';')) {
    if (!token) continue
    const [, key, value] = /^\s*([A-Z-]+)\s*=\s*(\S+)\s*$/i.exec(token) ?? []
    if (!key || !value || parts.has(key.toUpperCase())) return invalid
    parts.set(key.toUpperCase(), value.toUpperCase())
  }

  // First the parts on their own. Anything that breaks RFC 5545 makes the rule invalid.
  const freq = parts.get('FREQ') ?? ''
  if (!/^(SECONDLY|MINUTELY|HOURLY|DAILY|WEEKLY|MONTHLY|YEARLY)$/.test(freq)) return invalid
  const rawInterval = parts.get('INTERVAL') ?? '1'
  const interval = Number(rawInterval)
  const rawCount = parts.get('COUNT')
  const count = rawCount === undefined ? undefined : Number(rawCount)
  if (!/^\d+$/.test(rawInterval) || interval < 1) return invalid
  if (rawCount !== undefined && (!/^\d+$/.test(rawCount) || Number(rawCount) < 1)) return invalid
  const rawUntil = parts.get('UNTIL')
  const until = rawUntil === undefined ? undefined : parseUntil(rawUntil)
  // UNTIL and COUNT must not be used together.
  if (rawUntil !== undefined && (!until || rawCount !== undefined)) return invalid
  const weekStart = parts.get('WKST')
  if (weekStart !== undefined && !isWeekday(weekStart)) return invalid

  const rawByDay = parts.get('BYDAY')
  const byDay = rawByDay?.split(',').map(item => /^([+-]?\d{1,2})?(MO|TU|WE|TH|FR|SA|SU)$/.exec(item))
  if (byDay?.some(match => !match || (match[1] !== undefined && !isIntegerIn(Math.abs(Number(match[1])), 1, 53)))) return invalid
  const ordinals = byDay?.map(match => match![1] === undefined ? undefined : Number(match![1]))
  const weekdays = byDay?.map(match => match![2] as RepeatWeekday)
  if (ordinals?.some(value => value !== undefined) && freq !== 'MONTHLY' && freq !== 'YEARLY') return invalid
  const rawByMonthDay = parts.get('BYMONTHDAY')
  const byMonthDay = rawByMonthDay === undefined ? undefined : readNumberList(rawByMonthDay, 31)
  if (rawByMonthDay !== undefined && (!byMonthDay || freq === 'WEEKLY')) return invalid
  const rawByMonth = parts.get('BYMONTH')
  const byMonth = rawByMonth === undefined ? undefined : readNumberList(rawByMonth, 12, false)
  if (rawByMonth !== undefined && !byMonth) return invalid

  // Then whether every part has a place in the spec. A rule that would lose a part is unsupported.
  const unsupported: RepeatRuleReading = { kind: 'unsupported' }
  if (freq !== 'DAILY' && freq !== 'WEEKLY' && freq !== 'MONTHLY' && freq !== 'YEARLY') return unsupported
  if (interval > MAX_INTERVAL || (count ?? 0) > MAX_COUNT) return unsupported
  for (const key of parts.keys()) {
    if (!/^(FREQ|INTERVAL|COUNT|UNTIL|WKST|BYDAY|BYMONTHDAY|BYMONTH)$/.test(key)) return unsupported
  }
  const spec: RepeatRuleSpec = { freq, interval, endMode: until ? 'until' : count ? 'count' : 'never' }
  if (until) spec.until = until.date
  if (until?.time) spec.untilTime = until.time
  if (count) spec.count = count
  if (weekStart) spec.weekStart = weekStart as RepeatWeekday
  const monthDay = byMonthDay?.[0]
  if (byMonthDay && (byMonthDay.length > 1 || (monthDay! < 0 && monthDay !== -1))) return unsupported

  if (freq === 'DAILY') {
    if (byDay || byMonthDay || byMonth) return unsupported
  } else if (freq === 'WEEKLY') {
    if (byMonth) return unsupported
    if (weekdays) spec.byDay = sortWeekdays(weekdays)
  } else if (freq === 'MONTHLY') {
    if (byMonth || (byDay && byMonthDay)) return unsupported
    spec.monthlyMode = byDay ? 'weekday' : 'monthday'
    if (byDay) {
      const ordinal = ordinals![0]
      // `MO` alone means every Monday of the month, and `5MO` only the months that have five.
      if (byDay.length > 1 || (ordinal !== -1 && !isIntegerIn(ordinal, 1, 4))) return unsupported
      spec.monthlyOrdinal = ordinal as RepeatOrdinal
      spec.monthlyWeekday = weekdays![0]!
    } else if (monthDay !== undefined) spec.byMonthDay = monthDay
  } else {
    // A day without a month means that day of every month, not one day a year.
    if (byDay || (byMonthDay && !byMonth) || (byMonth && byMonth.length > 1)) return unsupported
    if (byMonth) spec.byMonth = byMonth[0]!
    if (monthDay !== undefined) spec.byMonthDay = monthDay
  }
  return { kind: 'ok', spec }
}

/** The spec of an RRULE string, or `undefined` when it is empty, invalid, or has parts the spec cannot hold. */
export function parseRepeatRule(raw?: string | null): RepeatRuleSpec | undefined {
  return readRepeatRule(raw).spec
}

/**
 * Writes a spec as RFC 5545 RRULE text. Returns `''` when the spec is not a complete rule, for example
 * `endMode: 'until'` without a date, because leaving the end out would make the rule endless.
 */
export function serializeRepeatRule(spec: RepeatRuleSpec): string {
  if (!isIntegerIn(spec.interval, 1, MAX_INTERVAL)) return ''
  const parts = [`FREQ=${spec.freq}`]
  if (spec.interval > 1) parts.push(`INTERVAL=${spec.interval}`)

  if (spec.freq === 'WEEKLY' && spec.byDay?.length) {
    parts.push(`BYDAY=${sortWeekdays(spec.byDay).join(',')}`)
  } else if (spec.freq === 'MONTHLY') {
    if (spec.monthlyMode === 'weekday' && spec.monthlyOrdinal && spec.monthlyWeekday) {
      parts.push(`BYDAY=${spec.monthlyOrdinal}${spec.monthlyWeekday}`)
    } else if (spec.byMonthDay !== undefined) {
      parts.push(`BYMONTHDAY=${spec.byMonthDay}`)
    }
  } else if (spec.freq === 'YEARLY' && spec.byMonth !== undefined) {
    parts.push(`BYMONTH=${spec.byMonth}`)
    if (spec.byMonthDay !== undefined) parts.push(`BYMONTHDAY=${spec.byMonthDay}`)
  }

  if (spec.endMode === 'until') {
    const until = parsePlainDate(spec.until)
    if (!until) return ''
    parts.push(`UNTIL=${until.toString().replaceAll('-', '')}${spec.untilTime ?? ''}`)
  } else if (spec.endMode === 'count') {
    if (!isIntegerIn(spec.count, 1, MAX_COUNT)) return ''
    parts.push(`COUNT=${spec.count}`)
  }
  if (spec.weekStart) parts.push(`WKST=${spec.weekStart}`)
  return parts.join(';')
}

/** Days that fit the rule from `start` on, without the end of the rule. Stops at the last date of year 9999. */
function* matchingDates(spec: RepeatRuleSpec, start: CalendarDate): Generator<CalendarDate> {
  const { calendar } = start
  const { interval } = spec
  if (spec.freq === 'DAILY' || spec.freq === 'WEEKLY') {
    const first = calendar.toJulianDay(start)
    const last = calendar.toJulianDay(new CalendarDate(9999, 12, 31))
    const startDay = isoWeekdayIndex(start)
    const weekStart = WEEKDAY_ORDER[spec.weekStart ?? 'MO']
    const sinceWeekStart = (day: number) => (day - weekStart + 7) % 7
    const offsets = spec.freq === 'DAILY' ? [0]
      : (spec.byDay?.length ? sortWeekdays(spec.byDay).map(day => WEEKDAY_ORDER[day]) : [startDay])
        .map(sinceWeekStart).sort((a, b) => a - b)
    const step = spec.freq === 'DAILY' ? interval : interval * 7
    for (let base = spec.freq === 'DAILY' ? first : first - sinceWeekStart(startDay); base <= last; base += step) {
      for (const offset of offsets) {
        const day = base + offset
        if (day >= first && day <= last) yield toCalendarDate(calendar.fromJulianDay(day))
      }
    }
    return
  }

  const stepMonths = spec.freq === 'MONTHLY' ? interval : interval * 12
  const firstMonth = spec.freq === 'YEARLY' ? spec.byMonth ?? start.month : start.month
  for (let total = start.year * 12 + firstMonth - 1; total < 10000 * 12; total += stepMonths) {
    const year = Math.floor(total / 12)
    const month = total % 12 + 1
    const daysInMonth = new Date(Date.UTC(2000 + year % 400, month, 0)).getUTCDate()
    let day = spec.byMonthDay ?? start.day
    if (spec.freq === 'MONTHLY' && spec.monthlyMode === 'weekday' && spec.monthlyOrdinal && spec.monthlyWeekday) {
      const wanted = WEEKDAY_ORDER[spec.monthlyWeekday]
      const inFirstWeek = 1 + (wanted - isoWeekdayIndex(new CalendarDate(year, month, 1)) + 7) % 7
      day = spec.monthlyOrdinal > 0
        ? inFirstWeek + (spec.monthlyOrdinal - 1) * 7
        : inFirstWeek + Math.floor((daysInMonth - inFirstWeek) / 7) * 7
    } else if (day === -1) day = daysInMonth
    if (day < 1 || day > daysInMonth) continue
    const date = new CalendarDate(year, month, day)
    if (date.compare(start) >= 0) yield date
  }
}

/**
 * Every date of a rule in order, as plain ISO dates, computed only as far as they are read. An endless rule gives
 * an endless list, so take what you need.
 *
 * `startDate` is the day the rule starts (DTSTART). It counts as an occurrence only when it fits the rule: "every
 * Monday" from a Wednesday starts on the next Monday. `UNTIL` includes its own date, and `COUNT` counts from the
 * start. Months without the wanted day are skipped, as RFC 5545 says.
 */
export function* repeatOccurrences(rruleOrSpec: string | RepeatRuleSpec, startDate: string): Generator<string, void> {
  const spec = typeof rruleOrSpec === 'string' ? parseRepeatRule(rruleOrSpec) : rruleOrSpec
  const start = parsePlainDate(startDate)
  if (!spec || !start || !serializeRepeatRule(spec)) return
  const until = spec.endMode === 'until' ? parsePlainDate(spec.until) : undefined
  let left = spec.endMode === 'count' ? spec.count! : Infinity
  for (const date of matchingDates(spec, start)) {
    if (until && date.compare(until) > 0) return
    yield date.toString()
    if (--left <= 0) return
  }
}

/** The first `limit` dates of a rule on or after its start. See `repeatOccurrences`. */
export function nextRepeatOccurrences(rruleOrSpec: string | RepeatRuleSpec, startDate: string, limit = 5): string[] {
  const dates: string[] = []
  if (!(limit > 0)) return dates
  for (const date of repeatOccurrences(rruleOrSpec, startDate)) {
    dates.push(date)
    if (dates.length >= limit) break
  }
  return dates
}

/** The dates of a rule between two dates, both included, for example the days a calendar shows. */
export function repeatOccurrencesBetween(rruleOrSpec: string | RepeatRuleSpec, startDate: string, from: string, to: string): string[] {
  const first = parsePlainDate(from)
  const last = parsePlainDate(to)
  const dates: string[] = []
  if (!first || !last) return dates
  // Years have four digits, so plain ISO dates compare as text.
  for (const date of repeatOccurrences(rruleOrSpec, startDate)) {
    if (date > last.toString()) break
    if (date >= first.toString()) dates.push(date)
  }
  return dates
}

function localizedWeekdayName(code: RepeatWeekday, locale: string, style: 'long' | 'short' = 'long'): string {
  const index = WEEKDAY_ORDER[code]
  const date = referenceMonday().add({ days: index })
  return new DateFormatter(locale, { weekday: style, calendar: 'gregory', timeZone: 'UTC' }).format(date.toDate('UTC'))
}

function localizedMonthName(month: number, locale: string): string {
  const date = new CalendarDate(2026, month, 1)
  return new DateFormatter(locale, { month: 'long', calendar: 'gregory', timeZone: 'UTC' }).format(date.toDate('UTC'))
}

function localizedDayOfYear(month: number, day: number, locale: string): string {
  const date = new CalendarDate(2024, month, day)
  return new DateFormatter(locale, { month: 'long', day: 'numeric', calendar: 'gregory', timeZone: 'UTC' }).format(date.toDate('UTC'))
}

function localizedDate(iso: string, locale: string, dateStyle: 'medium' | 'long' = 'medium'): string {
  const date = parsePlainDate(iso)
  if (!date) return iso
  return new DateFormatter(locale, { dateStyle, calendar: 'gregory', timeZone: 'UTC' }).format(date.toDate('UTC'))
}

const joinNames = (names: readonly string[], last: string) =>
  names.length < 2 ? names[0] ?? '' : `${names.slice(0, -1).join(', ')} ${last} ${names.at(-1)}`

const everyMessages = {
  DAILY: ['repeatRule.everyDays', { one: 'Every day', other: 'Every {count} days' }],
  WEEKLY: ['repeatRule.everyWeeks', { one: 'Every week', other: 'Every {count} weeks' }],
  MONTHLY: ['repeatRule.everyMonths', { one: 'Every month', other: 'Every {count} months' }],
  YEARLY: ['repeatRule.everyYears', { one: 'Every year', other: 'Every {count} years' }],
} as const

const ordinalMessages = {
  1: ['repeatRule.onFirst', '{every} on the first {weekday}'],
  2: ['repeatRule.onSecond', '{every} on the second {weekday}'],
  3: ['repeatRule.onThird', '{every} on the third {weekday}'],
  4: ['repeatRule.onFourth', '{every} on the fourth {weekday}'],
  '-1': ['repeatRule.onLast', '{every} on the last {weekday}'],
} as const

const messageSentence = (spec: RepeatRuleSpec, locale: string, { t }: I18nContextValue): string => {
  const [everyKey, everyFallback] = everyMessages[spec.freq]
  const every = t(everyKey, everyFallback, { count: spec.interval })
  const english = isEnglish(locale)
  let rule = every
  if (spec.freq === 'WEEKLY' && spec.byDay?.length) {
    const names = sortWeekdays(spec.byDay).map(day => localizedWeekdayName(day, locale))
    const days = english ? joinNames(names, 'and') : getListFormatter(locale).format(names)
    rule = t('repeatRule.onWeekdays', '{every} on {days}', { every, days })
  } else if (spec.freq === 'MONTHLY') {
    if (spec.monthlyMode === 'weekday' && spec.monthlyOrdinal && spec.monthlyWeekday) {
      const [key, fallback] = ordinalMessages[spec.monthlyOrdinal]
      rule = t(key, fallback, { every, weekday: localizedWeekdayName(spec.monthlyWeekday, locale) })
    } else if (spec.byMonthDay === -1) rule = t('repeatRule.onLastDay', '{every} on the last day', { every })
    else if (spec.byMonthDay !== undefined) rule = t('repeatRule.onDay', '{every} on day {day}', { every, day: spec.byMonthDay })
  } else if (spec.freq === 'YEARLY' && spec.byMonth !== undefined) {
    const month = localizedMonthName(spec.byMonth, locale)
    if (spec.byMonthDay === -1) rule = t('repeatRule.onLastDayOfMonth', '{every} on the last day of {month}', { every, month })
    else if (spec.byMonthDay === undefined) rule = t('repeatRule.inMonth', '{every} in {month}', { every, month })
    else rule = t('repeatRule.onDate', '{every} on {date}', { every, date: localizedDayOfYear(spec.byMonth, spec.byMonthDay, locale) })
  }
  if (spec.endMode === 'until') {
    return t('repeatRule.until', '{rule}, until {date}', { rule, date: localizedDate(spec.until!, locale, english ? 'medium' : 'long') })
  }
  if (spec.endMode === 'count') {
    return t('repeatRule.times', { one: '{rule}, once', other: '{rule}, {count} times' }, { rule, count: spec.count! })
  }
  return rule
}

/** Accusative, after «у»: «у середу». Feminine names change the ordinal too: «у першу середу». */
const UK_WEEKDAYS: Record<RepeatWeekday, string> = {
  MO: 'понеділок', TU: 'вівторок', WE: 'середу', TH: 'четвер', FR: 'пʼятницю', SA: 'суботу', SU: 'неділю',
}
const UK_MONTHS_OF = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня']
const UK_MONTHS_IN = ['січні', 'лютому', 'березні', 'квітні', 'травні', 'червні', 'липні', 'серпні', 'вересні', 'жовтні', 'листопаді', 'грудні']

const ukrainianSentence = (spec: RepeatRuleSpec, locale: string): string => {
  // «Кожні 2 тижні», but «Раз на 21 тиждень»: «кожні» does not agree with the singular form.
  const every = (single: string, one: string, few: string, many: string) => {
    if (spec.interval === 1) return single
    const unit = ukPlural(spec.interval, one, few, many)
    return `${unit === one ? 'Раз на' : 'Кожні'} ${spec.interval} ${unit}`
  }
  let body: string
  if (spec.freq === 'DAILY') body = every('Щодня', 'день', 'дні', 'днів')
  else if (spec.freq === 'WEEKLY') {
    body = every('Щотижня', 'тиждень', 'тижні', 'тижнів')
    if (spec.byDay?.length) body += ` у ${joinNames(sortWeekdays(spec.byDay).map(day => UK_WEEKDAYS[day]), 'та')}`
  } else if (spec.freq === 'MONTHLY') {
    body = every('Щомісяця', 'місяць', 'місяці', 'місяців')
    if (spec.monthlyMode === 'weekday' && spec.monthlyOrdinal && spec.monthlyWeekday) {
      const feminine = /[ую]$/.test(UK_WEEKDAYS[spec.monthlyWeekday])
      const ordinals = feminine
        ? { 1: 'у першу', 2: 'у другу', 3: 'у третю', 4: 'у четверту', '-1': 'в останню' }
        : { 1: 'у перший', 2: 'у другий', 3: 'у третій', 4: 'у четвертий', '-1': 'в останній' }
      body += ` ${ordinals[spec.monthlyOrdinal]} ${UK_WEEKDAYS[spec.monthlyWeekday]}`
    } else if (spec.byMonthDay === -1) body += ' в останній день'
    else if (spec.byMonthDay !== undefined) body += ` ${spec.byMonthDay}-го числа`
  } else {
    body = every('Щороку', 'рік', 'роки', 'років')
    if (spec.byMonth !== undefined) {
      if (spec.byMonthDay === -1) body += ` в останній день ${UK_MONTHS_OF[spec.byMonth - 1]}`
      else if (spec.byMonthDay === undefined) body += ` у ${UK_MONTHS_IN[spec.byMonth - 1]}`
      else body += ` ${spec.byMonthDay} ${UK_MONTHS_OF[spec.byMonth - 1]}`
    }
  }
  if (spec.endMode === 'until') body += `, до ${localizedDate(spec.until!, locale, 'long')} включно`
  if (spec.endMode === 'count') body += `, ${spec.count} ${ukPlural(spec.count!, 'раз', 'рази', 'разів')}`
  return body
}

/**
 * Says a rule in words: in the language of `i18n` when its language pack has the sentences, in Ukrainian for a Ukrainian
 * locale, and in English for every other one. The English sentence is English throughout, with no weekday or month names
 * of another language in it. Returns `''` for a rule `parseRepeatRule` does not read.
 */
export function formatRepeatRule(rruleOrSpec: string | RepeatRuleSpec, locale?: string, i18n: I18nContextValue = defaultI18nContext()): string {
  const spec = typeof rruleOrSpec === 'string' ? parseRepeatRule(rruleOrSpec) : rruleOrSpec
  if (!spec || !serializeRepeatRule(spec)) return ''
  const translated = i18n.raw('repeatRule.everyWeeks') !== undefined
  const resolved = translated ? i18n.locale : dateLocale(locale ?? (i18n.hasProvider ? i18n.locale : undefined))
  if (isUkrainian(resolved)) return ukrainianSentence(spec, resolved)
  return messageSentence(spec, translated || isEnglish(resolved) ? resolved : 'en-US', i18n)
}

/** The parts a rule takes from its start date when it does not name them. */
function defaultsForStart(start: CalendarDate) {
  const weekday = REPEAT_WEEKDAYS[isoWeekdayIndex(start)]!
  const week = Math.ceil(start.day / 7)
  return {
    byDay: [weekday],
    monthlyMode: 'monthday' as const,
    monthlyOrdinal: (week > 4 ? -1 : week) as RepeatOrdinal,
    monthlyWeekday: weekday,
    byMonthDay: start.day,
    byMonth: start.month,
  }
}

type RuleField = 'interval' | 'until' | 'count'

/** RFC 5545 RRULE editor state with localized summary and 5-date preview shared by every adapter. */
export class RepeatRuleState {
  noValidate = false
  /** Set on connect. Before that the field does not use today's date, which differs between server and client. */
  connected = false
  private readonly id: string
  private options: RepeatRuleOptions
  /** The rule text is the value. An untouched rule goes back to the owner exactly as it came. */
  private text: string
  /** What the person typed while it is not a usable number or date yet. */
  private drafts: Partial<Record<RuleField, string>> = {}
  /** Choices of the frequencies and ends that are not shown now, so switching back finds them again. */
  private memory: Partial<RepeatRuleSpec> = {}
  private requested: string | undefined
  private touched = false
  private status = ''
  private cache: { text: string; reading: RepeatRuleReading } | undefined

  constructor(id: string, options: RepeatRuleOptions = {}) {
    this.id = id
    this.options = options
    this.text = options.value ?? options.defaultValue ?? ''
  }

  private get locked() { return !!(this.options.disabled || this.options.readOnly) }
  get locale() { return dateLocale(this.options.locale ?? this.options.i18n?.locale) }
  private get labels(): RepeatRuleLabels {
    const { i18n = defaultI18nContext(), labels } = this.options
    const base = isUkrainian(this.locale) ? ukrainianLabels : englishLabels
    const texts = (Object.keys(base) as (keyof RepeatRuleLabels)[]).map(name => [name, i18n.t(`repeatRule.${name}`, base[name])])
    return { ...Object.fromEntries(texts) as RepeatRuleLabels, ...labels }
  }
  private get start(): CalendarDate {
    return parsePlainDate(this.options.startDate) ?? currentDate(this.locale, 'gregory')
  }
  /** The start date once it is safe to show. */
  private get shownStart(): CalendarDate | undefined {
    return this.connected || parsePlainDate(this.options.startDate) ? this.start : undefined
  }
  private get reading(): RepeatRuleReading {
    const text = this.value
    if (this.cache?.text !== text) this.cache = { text, reading: readRepeatRule(text) }
    return this.cache.reading
  }

  get value(): string { return this.options.value ?? this.text }

  sync(options: RepeatRuleOptions): void {
    const previous = this.options.value
    this.options = options
    if (options.value === previous) return
    this.text = options.value ?? previous ?? ''
    // The owner accepting a request is not a new value: text still being typed stays.
    if (options.value !== this.requested) this.drafts = {}
    this.requested = undefined
  }

  setValue(raw: string): void {
    this.text = raw
    this.drafts = {}
  }

  /** Text of the interval, count or end date control. Returns the new rule when the text changes it. */
  input(field: RuleField, text: string): string | undefined {
    if (this.locked || !this.reading.spec) return
    const complete = field === 'until'
      // A year is typed digit by digit, so `0002-01-05` is a date on the way to `2026-01-05`.
      ? (parsePlainDate(text)?.year ?? 0) >= 1000
      : /^\d+$/.test(text) && isIntegerIn(Number(text), 1, field === 'interval' ? MAX_INTERVAL : MAX_COUNT)
    if (!complete) {
      this.drafts[field] = text
      return
    }
    delete this.drafts[field]
    if (field === 'interval') return this.updateSpec({ interval: Number(text) })
    return this.updateSpec(field === 'until' ? { endMode: 'until', until: text } : { endMode: 'count', count: Number(text) })
  }

  /** `''` removes the rule. Choosing a frequency replaces a rule the field cannot edit. */
  setFrequency(freq: RepeatFrequency | '' | 'CUSTOM'): string | undefined {
    if (this.locked || freq === 'CUSTOM') return
    if (freq) return this.updateSpec({ freq })
    if (this.reading.spec) this.remember(this.reading.spec)
    this.drafts = {}
    return this.request('', this.labels.freqNone)
  }

  /** Changes parts of the rule. Returns the new rule, or `undefined` when it stays the same. */
  updateSpec(patch: Partial<RepeatRuleSpec>): string | undefined {
    if (this.locked) return
    const previous: RepeatRuleSpec = this.reading.spec ?? { freq: 'WEEKLY', interval: 1, endMode: 'never' }
    if (this.reading.spec) this.remember(previous)
    const defaults = defaultsForStart(this.start)
    const known = { ...defaults, ...this.memory }
    const next: RepeatRuleSpec = { ...previous, ...patch }
    if (patch.freq && patch.freq !== this.reading.spec?.freq) {
      if (next.freq === 'WEEKLY' && !next.byDay?.length) next.byDay = known.byDay
      if (next.freq === 'MONTHLY') {
        next.monthlyMode ??= known.monthlyMode
        if (next.monthlyMode === 'monthday') next.byMonthDay ??= known.byMonthDay
      }
      if (next.freq === 'YEARLY') {
        next.byMonth ??= known.byMonth
        next.byMonthDay ??= known.byMonthDay
      }
    }
    if (next.freq === 'MONTHLY' && next.monthlyMode === 'weekday') {
      next.monthlyOrdinal ??= known.monthlyOrdinal
      next.monthlyWeekday ??= known.monthlyWeekday
    } else if (next.freq === 'MONTHLY' && patch.monthlyMode) next.byMonthDay ??= known.byMonthDay
    if (next.freq === 'YEARLY' && next.byMonthDay !== undefined) next.byMonth ??= defaults.byMonth
    if (next.endMode === 'until') next.until ??= this.memory.until ?? this.defaultUntil()
    if (next.endMode === 'count') next.count ??= this.memory.count ?? 5
    if (next.endMode !== 'until') delete this.drafts.until
    if (next.endMode !== 'count') delete this.drafts.count
    return this.request(serializeRepeatRule(next), this.sentence(next))
  }

  toggleWeekday(code: RepeatWeekday): string | undefined {
    if (this.locked) return
    const current = this.shownSpec().byDay ?? []
    const byDay = current.includes(code) ? current.filter(day => day !== code) : [...current, code]
    if (!byDay.length) {
      // A weekly rule needs a weekday. Say why the last one stays.
      this.status = this.labels.weekdaysRequired
      return
    }
    return this.updateSpec({ byDay })
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.text = this.options.defaultValue ?? ''
    this.drafts = {}
    this.memory = {}
    this.touched = false
    this.status = ''
  }

  get view(): RepeatRuleView {
    const { errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, firstDayOfWeek } = this.options
    const locale = this.locale
    const labels = this.labels
    const { kind } = this.reading
    const editable = kind === 'ok'
    const custom = kind === 'unsupported' || kind === 'invalid'
    const spec = this.shownSpec()
    const start = this.shownStart
    const previewCount = Math.trunc(this.options.previewCount ?? 5) || 5
    const unavailable = new Set(this.options.unavailableDates ?? [])
    const preview: RepeatRulePreviewItem[] = (editable && start
      ? nextRepeatOccurrences(this.reading.spec!, start.toString(), Math.max(1, Math.min(20, previewCount)))
      : []
    ).map(iso => ({
      value: iso,
      text: localizedDate(iso, locale),
      unavailable: unavailable.has(iso) || !!this.options.isDateUnavailable?.(iso),
    }))

    // Order weekday buttons by the locale's first weekday.
    const startOffset = isoWeekdayIndex(startOfWeek(referenceMonday(), locale, firstDayOfWeek))
    const weekdays: RepeatRuleWeekdayOption[] = Array.from({ length: 7 }, (_, index) => {
      const code = REPEAT_WEEKDAYS[(startOffset + index) % 7]!
      return {
        code,
        short: localizedWeekdayName(code, locale, 'short'),
        long: localizedWeekdayName(code, locale, 'long'),
        selected: !!spec.byDay?.includes(code),
      }
    })

    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const problem = this.problem(labels)
    const validation = this.locked ? '' : problem.text || (this.options.required && !this.value ? labels.required : '')
    const visible = problem.immediate || (!this.locked && (this.touched || behavior === 'aria'))
    const error = errorMessage || (visible ? problem.text || validation : '')
    const fieldName = ariaLabel || label
    const part = (name: string) => fieldName ? `${fieldName}: ${name}` : name
    const minDate = parsePlainDate(this.options.min)
    const minUntil = minDate && start ? (minDate.compare(start) > 0 ? minDate : start) : minDate ?? start

    return {
      value: this.value,
      editable,
      frequency: editable ? spec.freq : custom ? 'CUSTOM' : '',
      spec,
      intervalText: this.drafts.interval ?? String(spec.interval),
      untilText: this.drafts.until ?? spec.until ?? '',
      countText: this.drafts.count ?? String(spec.count ?? ''),
      captions: labels,
      sentence: kind === 'unsupported' ? `${labels.unsupported} ${this.value}` : editable ? this.sentence(this.reading.spec!) : '',
      preview,
      previewHeading: labels.previewHeading,
      previewEmpty: start ? labels.previewEmpty : '',
      unavailableBadge: labels.unavailableBadge,
      groupLabel: ariaLabelledby ? undefined : fieldName || labels.field,
      frequencyLabel: part(labels.frequency),
      intervalLabel: part(labels.interval),
      weekdaysLabel: part(labels.weekdays),
      monthlyModeLabel: part(labels.monthlyMode),
      dayOfMonthLabel: part(labels.dayOfMonth),
      ordinalLabel: part(labels.ordinal),
      weekdayLabel: part(labels.weekday),
      monthLabel: part(labels.month),
      endsLabel: part(labels.ends),
      untilDateLabel: part(labels.untilDate),
      occurrencesLabel: part(labels.occurrences),
      frequencies: [
        { value: '', label: labels.freqNone },
        { value: 'DAILY', label: labels.freqDaily },
        { value: 'WEEKLY', label: labels.freqWeekly },
        { value: 'MONTHLY', label: labels.freqMonthly },
        { value: 'YEARLY', label: labels.freqYearly },
        ...(custom ? [{ value: 'CUSTOM' as const, label: labels.freqCustom }] : []),
      ],
      weekdays,
      monthlyModes: [
        { value: 'monthday', label: labels.monthlyByDay },
        { value: 'weekday', label: labels.monthlyByWeekday },
      ],
      ordinals: [
        { value: 1, label: labels.ordinalFirst },
        { value: 2, label: labels.ordinalSecond },
        { value: 3, label: labels.ordinalThird },
        { value: 4, label: labels.ordinalFourth },
        { value: -1, label: labels.ordinalLast },
      ],
      monthDays: [
        ...Array.from({ length: 31 }, (_, index) => ({ value: index + 1, label: String(index + 1) })),
        { value: -1, label: labels.lastDay },
      ],
      months: Array.from({ length: 12 }, (_, index) => ({ value: index + 1, label: localizedMonthName(index + 1, locale) })),
      endModes: [
        { value: 'never', label: labels.endNever },
        { value: 'until', label: labels.endUntil },
        { value: 'count', label: labels.endCount },
      ],
      minUntil: minUntil?.toString(),
      maxUntil: parsePlainDate(this.options.max)?.toString(),
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      errorId: `${this.id}-error`,
      errorField: error && !errorMessage ? (problem.text ? problem.field : 'freq') : undefined,
      customValidity: behavior === 'native' ? validation : '',
      behavior,
      locked: this.locked,
      status: this.status,
    }
  }

  /** The rule with the parts it leaves to the start date filled in, for the controls to show. */
  private shownSpec(): RepeatRuleSpec {
    const spec = this.reading.spec ?? { freq: 'WEEKLY', interval: 1, endMode: 'never' }
    const start = this.shownStart
    return start ? { ...defaultsForStart(start), ...spec } : spec
  }

  private remember(spec: RepeatRuleSpec): void { this.memory = { ...this.memory, ...spec } }

  private sentence(spec: RepeatRuleSpec): string {
    return this.options.formatSentence?.(spec, this.locale) ?? formatRepeatRule(spec, this.locale, this.options.i18n)
  }

  private defaultUntil(): string {
    const start = this.start
    const max = parsePlainDate(this.options.max)
    const min = parsePlainDate(this.options.min)
    let until = start.add({ months: 3 })
    if (min && until.compare(min) < 0) until = min
    if (max && until.compare(max) > 0) until = max
    return until.toString()
  }

  /** What is wrong with the rule. An unfinished text waits until the person leaves; the rest shows at once. */
  private problem(labels: RepeatRuleLabels): { text: string; field?: string; immediate?: boolean } {
    const { kind, spec } = this.reading
    if (kind === 'invalid') return { text: labels.invalid, field: 'freq', immediate: true }
    if (!spec || this.locked) return { text: '' }
    if (this.drafts.interval !== undefined) return { text: labels.intervalInvalid, field: 'interval' }
    if (this.drafts.count !== undefined) return { text: labels.countInvalid, field: 'count' }
    if (this.drafts.until !== undefined) return { text: labels.untilRequired, field: 'until' }
    if (spec.endMode !== 'until') return { text: '' }
    const until = parsePlainDate(spec.until)!
    const start = this.shownStart
    const min = parsePlainDate(this.options.min)
    const max = parsePlainDate(this.options.max)
    if (start && until.compare(start) < 0) return { text: labels.untilBeforeStart, field: 'until', immediate: true }
    if ((min && until.compare(min) < 0) || (max && until.compare(max) > 0)) {
      return { text: labels.untilOutOfRange, field: 'until', immediate: true }
    }
    return { text: '' }
  }

  private request(next: string, status: string): string | undefined {
    if (next === this.value) return
    if (this.options.value === undefined) this.text = next
    else this.requested = next
    this.status = status
    return next
  }
}

export function syncRepeatRule(root: HTMLElement, view: RepeatRuleView): void {
  const values: Record<string, string> = {
    freq: view.frequency,
    interval: view.intervalText,
    monthlyMode: view.spec.monthlyMode ?? 'monthday',
    byMonthDay: String(view.spec.byMonthDay ?? 1),
    monthlyOrdinal: String(view.spec.monthlyOrdinal ?? 1),
    monthlyWeekday: view.spec.monthlyWeekday ?? 'MO',
    byMonth: String(view.spec.byMonth ?? 1),
    endMode: view.spec.endMode,
    until: view.untilText,
    count: view.countText,
  }
  for (const control of root.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-rr-field]')) {
    const field = control.dataset.rrField!
    const value = values[field] ?? ''
    if (control.value !== value) control.value = value
    setFieldError(control, view.errorId, field === view.errorField)
  }

  const hidden = root.querySelector<HTMLInputElement>('.repeat-rule-value')
  if (hidden && hidden.value !== view.value) hidden.value = view.value
  const proxy = root.querySelector<HTMLInputElement>('.repeat-rule-proxy')
  if (proxy) {
    if (proxy.value !== view.value) proxy.value = view.value
    proxy.setCustomValidity(view.customValidity)
  }
}

export function connectRepeatRule(root: HTMLElement, state: RepeatRuleState, binding: RepeatRuleBinding): () => void {
  const events = new AbortController()
  const { signal } = events
  const update = (next?: string) => {
    syncRepeatRule(root, state.view)
    if (next !== undefined) binding.onValueChange(next)
    binding.render()
  }

  const handleField = (control: HTMLInputElement | HTMLSelectElement) => {
    const { value } = control
    switch (control.dataset.rrField) {
      case 'freq': return update(state.setFrequency(value as RepeatFrequency | '' | 'CUSTOM'))
      case 'interval': return update(state.input('interval', value))
      case 'until': return update(state.input('until', value))
      case 'count': return update(state.input('count', value))
      case 'monthlyMode': return update(state.updateSpec({ monthlyMode: value as RepeatMonthlyMode }))
      case 'byMonthDay': return update(state.updateSpec({ byMonthDay: Number(value) }))
      case 'monthlyOrdinal': return update(state.updateSpec({ monthlyOrdinal: Number(value) as RepeatOrdinal }))
      case 'monthlyWeekday': return update(state.updateSpec({ monthlyWeekday: value as RepeatWeekday }))
      case 'byMonth': return update(state.updateSpec({ byMonth: Number(value) }))
      case 'endMode': return update(state.updateSpec({ endMode: value as RepeatEndMode }))
    }
  }

  root.addEventListener('change', event => {
    const target = event.target
    if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement) handleField(target)
  }, { signal })
  root.addEventListener('input', event => {
    // A select also sends `change`, which is enough.
    if (event.target instanceof HTMLInputElement) handleField(event.target)
  }, { signal })

  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-rr-weekday]') : null
    if (button && root.contains(button)) {
      update(state.toggleWeekday(button.dataset.rrWeekday as RepeatWeekday))
    }
  }, { signal })
  redirectProxyFocus(root, '.repeat-rule-proxy', signal, () =>
    root.querySelector<HTMLElement>('[data-rr-field][aria-invalid="true"]') ?? root.querySelector<HTMLElement>('[data-rr-field="freq"]'))

  connectFieldLifecycle(root, signal, {
    leave: () => {
      state.showValidation()
      update()
    },
    invalid: () => {
      state.showValidation()
      update()
    },
    reset: () => {
      state.reset()
      update()
    },
    noValidateChange: noValidate => {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      update()
    },
  })
  if (!state.connected) {
    state.connected = true
    update()
  }

  return () => events.abort()
}
