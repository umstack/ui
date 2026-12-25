import { CalendarDate, DateFormatter, startOfWeek, toCalendar, toCalendarDate } from '@internationalized/date'
import type { DayOfWeek } from '@internationalized/date'
import { mergeAriaIds } from './a11y.js'
import { currentDate, dateLocale, isoWeekdayIndex, parseDateValue } from './date.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { ValidationBehavior } from './types.js'

export type RepeatFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
export type RepeatWeekday = 'MO' | 'TU' | 'WE' | 'TH' | 'FR' | 'SA' | 'SU'
export type RepeatEndMode = 'never' | 'until' | 'count'
export type RepeatMonthlyMode = 'monthday' | 'weekday'
export type RepeatOrdinal = 1 | 2 | 3 | 4 | -1

export const REPEAT_WEEKDAYS: readonly RepeatWeekday[] = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
const WEEKDAY_ORDER: Record<RepeatWeekday, number> = { MO: 0, TU: 1, WE: 2, TH: 3, FR: 4, SA: 5, SU: 6 }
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
  /** Plain calendar end date (`YYYY-MM-DD`) when `endMode === 'until'`. */
  until?: string
  /** Occurrence count (`>= 1`) when `endMode === 'count'`. */
  count?: number
}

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
  ordinalFirst: string
  ordinalSecond: string
  ordinalThird: string
  ordinalFourth: string
  ordinalLast: string
  required: string
  invalid: string
  untilBeforeStart: string
  untilOutOfRange: string
  countInvalid: string
  weekdaysRequired: string
}

export interface RepeatRuleOptions {
  /** Controlled RFC 5545 RRULE string (e.g. `FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20261231`). */
  value?: string
  defaultValue?: string
  /** Plain ISO start date (`YYYY-MM-DD`) used for preview and default day/month. */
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
  spec: RepeatRuleSpec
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
  frequencies: { value: RepeatFrequency; label: string }[]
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
  ordinalFirst: 'First',
  ordinalSecond: 'Second',
  ordinalThird: 'Third',
  ordinalFourth: 'Fourth',
  ordinalLast: 'Last',
  required: 'Enter a repeat rule.',
  invalid: 'Enter a valid repeat rule.',
  untilBeforeStart: 'End date must be on or after the start date.',
  untilOutOfRange: 'End date is outside the allowed range.',
  countInvalid: 'Occurrences must be at least 1.',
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
  ordinalFirst: 'Перший',
  ordinalSecond: 'Другий',
  ordinalThird: 'Третій',
  ordinalFourth: 'Четвертий',
  ordinalLast: 'Останній',
  required: 'Вкажіть правило повторення.',
  invalid: 'Вкажіть коректне правило повторення.',
  untilBeforeStart: 'Дата завершення має бути не раніше початкової дати.',
  untilOutOfRange: 'Дата завершення поза дозволеним діапазоном.',
  countInvalid: 'Кількість повторів має бути не менше 1.',
  weekdaysRequired: 'Оберіть принаймні один день тижня.',
}

function isUkrainian(locale: string): boolean {
  return locale.toLowerCase().startsWith('uk')
}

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

function formatCompactDate(isoDate: string): string {
  return isoDate.replaceAll('-', '')
}

function parseUntilDate(raw: string): string | undefined {
  const match = /^(\d{4})(\d{2})(\d{2})(?:T\d{6}Z?)?$/i.exec(raw.trim())
  if (!match) return
  const iso = `${match[1]}-${match[2]}-${match[3]}`
  return parsePlainDate(iso)?.toString()
}

function sortWeekdays(days: readonly RepeatWeekday[]): RepeatWeekday[] {
  return [...new Set(days)].sort((a, b) => WEEKDAY_ORDER[a] - WEEKDAY_ORDER[b])
}

/** Parses an RFC 5545 RRULE string (for the supported subset) into a structured spec. */
export function parseRepeatRule(raw?: string | null): RepeatRuleSpec | undefined {
  if (!raw) return
  const cleaned = raw.trim().replace(/^RRULE:/i, '')
  if (!cleaned) return
  const parts = new Map<string, string>()
  for (const token of cleaned.split(';')) {
    if (!token) continue
    const eq = token.indexOf('=')
    if (eq <= 0) return
    const key = token.slice(0, eq).trim().toUpperCase()
    const val = token.slice(eq + 1).trim().toUpperCase()
    if (!key || !val || parts.has(key)) return
    parts.set(key, val)
  }

  const freq = parts.get('FREQ')
  if (freq !== 'DAILY' && freq !== 'WEEKLY' && freq !== 'MONTHLY' && freq !== 'YEARLY') return

  let interval = 1
  const rawInterval = parts.get('INTERVAL')
  if (rawInterval !== undefined) {
    if (!/^\d+$/.test(rawInterval)) return
    interval = Number(rawInterval)
    if (interval < 1 || interval > 999) return
  }

  const rawUntil = parts.get('UNTIL')
  const rawCount = parts.get('COUNT')
  // RFC 5545 forbids specifying both UNTIL and COUNT.
  if (rawUntil !== undefined && rawCount !== undefined) return

  let endMode: RepeatEndMode = 'never'
  let until: string | undefined
  let count: number | undefined
  if (rawUntil !== undefined) {
    const parsedUntil = parseUntilDate(rawUntil)
    if (!parsedUntil) return
    endMode = 'until'
    until = parsedUntil
  } else if (rawCount !== undefined) {
    if (!/^\d+$/.test(rawCount)) return
    count = Number(rawCount)
    if (count < 1 || count > 9999) return
    endMode = 'count'
  }

  const spec: RepeatRuleSpec = { freq, interval, endMode, until, count }

  const rawByDay = parts.get('BYDAY')
  const rawByMonthDay = parts.get('BYMONTHDAY')
  const rawByMonth = parts.get('BYMONTH')

  if (freq === 'WEEKLY' && rawByDay !== undefined) {
    const list: RepeatWeekday[] = []
    for (const item of rawByDay.split(',')) {
      if (typeof WEEKDAY_ORDER[item as RepeatWeekday] !== 'number') return
      list.push(item as RepeatWeekday)
    }
    if (!list.length) return
    spec.byDay = sortWeekdays(list)
  } else if (freq === 'MONTHLY') {
    if (rawByDay !== undefined) {
      const match = /^(-?1|[1-4])(MO|TU|WE|TH|FR|SA|SU)$/.exec(rawByDay)
      if (!match) return
      spec.monthlyMode = 'weekday'
      spec.monthlyOrdinal = Number(match[1]) as RepeatOrdinal
      spec.monthlyWeekday = match[2] as RepeatWeekday
    } else {
      spec.monthlyMode = 'monthday'
      if (rawByMonthDay !== undefined) {
        if (!/^-?\d+$/.test(rawByMonthDay)) return
        const day = Number(rawByMonthDay)
        if (day !== -1 && (day < 1 || day > 31)) return
        spec.byMonthDay = day
      }
    }
  } else if (freq === 'YEARLY') {
    if (rawByMonth !== undefined) {
      if (!/^\d+$/.test(rawByMonth)) return
      const month = Number(rawByMonth)
      if (month < 1 || month > 12) return
      spec.byMonth = month
    }
    if (rawByMonthDay !== undefined) {
      if (!/^-?\d+$/.test(rawByMonthDay)) return
      const day = Number(rawByMonthDay)
      if (day !== -1 && (day < 1 || day > 31)) return
      spec.byMonthDay = day
    }
  } else if (rawByDay !== undefined || rawByMonthDay !== undefined || rawByMonth !== undefined) {
    return
  }

  for (const key of parts.keys()) {
    if (key !== 'FREQ' && key !== 'INTERVAL' && key !== 'BYDAY' && key !== 'BYMONTHDAY' && key !== 'BYMONTH' && key !== 'UNTIL' && key !== 'COUNT') {
      return
    }
  }

  return spec
}

/** Serializes a repeat rule spec into canonical RFC 5545 RRULE text. */
export function serializeRepeatRule(spec: RepeatRuleSpec): string {
  const parts = [`FREQ=${spec.freq}`]
  const interval = Number.isInteger(spec.interval) && spec.interval > 1 ? Math.min(999, spec.interval) : 1
  if (interval > 1) parts.push(`INTERVAL=${interval}`)

  if (spec.freq === 'WEEKLY' && spec.byDay?.length) {
    parts.push(`BYDAY=${sortWeekdays(spec.byDay).join(',')}`)
  } else if (spec.freq === 'MONTHLY') {
    if (spec.monthlyMode === 'weekday' && spec.monthlyOrdinal && spec.monthlyWeekday) {
      parts.push(`BYDAY=${spec.monthlyOrdinal}${spec.monthlyWeekday}`)
    } else if (spec.byMonthDay !== undefined) {
      parts.push(`BYMONTHDAY=${spec.byMonthDay}`)
    }
  } else if (spec.freq === 'YEARLY') {
    if (spec.byMonth !== undefined) parts.push(`BYMONTH=${spec.byMonth}`)
    if (spec.byMonthDay !== undefined) parts.push(`BYMONTHDAY=${spec.byMonthDay}`)
  }

  if (spec.endMode === 'until' && spec.until && parsePlainDate(spec.until)) {
    parts.push(`UNTIL=${formatCompactDate(spec.until)}`)
  } else if (spec.endMode === 'count' && spec.count && spec.count >= 1) {
    parts.push(`COUNT=${Math.trunc(spec.count)}`)
  }
  return parts.join(';')
}

/** Generates up to `limit` upcoming plain ISO dates (`YYYY-MM-DD`) starting on or after `startDate`. */
export function nextRepeatOccurrences(
  rruleOrSpec: string | RepeatRuleSpec,
  startDate: string,
  limit = 5,
): string[] {
  const spec = typeof rruleOrSpec === 'string' ? parseRepeatRule(rruleOrSpec) : rruleOrSpec
  const start = parsePlainDate(startDate)
  if (!spec || !start || limit <= 0) return []

  const interval = Math.max(1, Math.trunc(spec.interval || 1))
  const until = spec.endMode === 'until' && spec.until ? parsePlainDate(spec.until) : undefined
  if (until && start.compare(until) > 0) return []
  const maxCount = spec.endMode === 'count' && spec.count ? Math.min(limit, Math.trunc(spec.count)) : limit
  if (maxCount <= 0) return []

  const results: string[] = []

  if (spec.freq === 'DAILY') {
    let cursor = start
    for (let step = 0; step < maxCount; step++) {
      if (until && cursor.compare(until) > 0) break
      results.push(cursor.toString())
      cursor = cursor.add({ days: interval })
    }
    return results
  }

  if (spec.freq === 'WEEKLY') {
    const startDow = isoWeekdayIndex(start)
    const active = spec.byDay?.length
      ? sortWeekdays(spec.byDay).map(day => WEEKDAY_ORDER[day])
      : [startDow]
    const week0Monday = start.subtract({ days: startDow })
    for (let step = 0; step < 5000 && results.length < maxCount; step++) {
      const monday = week0Monday.add({ days: step * interval * 7 })
      if (until && monday.compare(until) > 0) break
      for (const dow of active) {
        const candidate = monday.add({ days: dow })
        if (candidate.compare(start) < 0) continue
        if (until && candidate.compare(until) > 0) return results
        results.push(candidate.toString())
        if (results.length >= maxCount) return results
      }
    }
    return results
  }

  if (spec.freq === 'MONTHLY') {
    const startMonthTotal = start.year * 12 + (start.month - 1)
    for (let step = 0; step < 2400 && results.length < maxCount; step++) {
      const monthTotal = startMonthTotal + step * interval
      const year = Math.floor(monthTotal / 12)
      const month = (monthTotal % 12) + 1
      if (year > 9999) break
      const firstOfMonth = new CalendarDate(year, month, 1)
      if (until && firstOfMonth.compare(until) > 0) break
      let candidate: CalendarDate | undefined
      const daysInMonth = firstOfMonth.calendar.getDaysInMonth(firstOfMonth)
      if (spec.monthlyMode === 'weekday' && spec.monthlyOrdinal && spec.monthlyWeekday) {
        const targetDow = WEEKDAY_ORDER[spec.monthlyWeekday]
        const matches: CalendarDate[] = []
        for (let day = 1; day <= daysInMonth; day++) {
          const date = new CalendarDate(year, month, day)
          if (isoWeekdayIndex(date) === targetDow) matches.push(date)
        }
        candidate = spec.monthlyOrdinal > 0
          ? matches[spec.monthlyOrdinal - 1]
          : matches[matches.length + spec.monthlyOrdinal]
      } else {
        const wanted = spec.byMonthDay ?? start.day
        if (wanted === -1) candidate = new CalendarDate(year, month, daysInMonth)
        else if (wanted >= 1 && wanted <= daysInMonth) candidate = new CalendarDate(year, month, wanted)
      }
      if (!candidate || candidate.compare(start) < 0) continue
      if (until && candidate.compare(until) > 0) break
      results.push(candidate.toString())
    }
    return results
  }

  // YEARLY
  const targetMonth = spec.byMonth ?? start.month
  const targetDay = spec.byMonthDay ?? start.day
  for (let step = 0; step < 500 && results.length < maxCount; step++) {
    const year = start.year + step * interval
    if (year > 9999) break
    const firstOfMonth = new CalendarDate(year, targetMonth, 1)
    if (until && firstOfMonth.compare(until) > 0) break
    const daysInMonth = firstOfMonth.calendar.getDaysInMonth(firstOfMonth)
    const day = targetDay === -1 ? daysInMonth : (targetDay >= 1 && targetDay <= daysInMonth ? targetDay : undefined)
    if (day === undefined) continue
    const candidate = new CalendarDate(year, targetMonth, day)
    if (candidate.compare(start) < 0) continue
    if (until && candidate.compare(until) > 0) break
    results.push(candidate.toString())
  }
  return results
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

function localizedDate(iso: string, locale: string): string {
  const date = parsePlainDate(iso)
  if (!date) return iso
  return new DateFormatter(locale, { dateStyle: 'medium', calendar: 'gregory', timeZone: 'UTC' }).format(date.toDate('UTC'))
}

/** Formats an RRULE or spec into a human-readable sentence in English or Ukrainian (with locale-formatted dates/weekdays). */
export function formatRepeatRule(rruleOrSpec: string | RepeatRuleSpec, locale?: string): string {
  const spec = typeof rruleOrSpec === 'string' ? parseRepeatRule(rruleOrSpec) : rruleOrSpec
  if (!spec) return ''
  const resolvedLocale = dateLocale(locale)
  const uk = isUkrainian(resolvedLocale)
  const interval = Math.max(1, Math.trunc(spec.interval || 1))

  const weekdayList = (days: readonly RepeatWeekday[]) => {
    const names = sortWeekdays(days).map(day => localizedWeekdayName(day, resolvedLocale, 'long'))
    if (names.length <= 1) return names[0] ?? ''
    const conjunction = uk ? ' та ' : ' and '
    return `${names.slice(0, -1).join(', ')}${conjunction}${names[names.length - 1]}`
  }

  let body = ''
  if (spec.freq === 'DAILY') {
    body = uk
      ? (interval === 1 ? 'Щодня' : `Кожні ${interval} ${ukPlural(interval, 'день', 'дні', 'днів')}`)
      : (interval === 1 ? 'Every day' : `Every ${interval} days`)
  } else if (spec.freq === 'WEEKLY') {
    const base = uk
      ? (interval === 1 ? 'Щотижня' : `Кожні ${interval} ${ukPlural(interval, 'тиждень', 'тижні', 'тижнів')}`)
      : (interval === 1 ? 'Every week' : `Every ${interval} weeks`)
    const days = spec.byDay?.length ? weekdayList(spec.byDay) : ''
    body = days ? (uk ? `${base} (${days})` : `${base} on ${days}`) : base
  } else if (spec.freq === 'MONTHLY') {
    const base = uk
      ? (interval === 1 ? 'Щомісяця' : `Кожні ${interval} ${ukPlural(interval, 'місяць', 'місяці', 'місяців')}`)
      : (interval === 1 ? 'Every month' : `Every ${interval} months`)
    if (spec.monthlyMode === 'weekday' && spec.monthlyOrdinal && spec.monthlyWeekday) {
      const ordMap = uk
        ? { 1: '1-й', 2: '2-й', 3: '3-й', 4: '4-й', '-1': 'останній' }
        : { 1: 'first', 2: 'second', 3: 'third', 4: 'fourth', '-1': 'last' }
      const wd = localizedWeekdayName(spec.monthlyWeekday, resolvedLocale, 'long')
      body = uk ? `${base}: ${ordMap[spec.monthlyOrdinal]} ${wd}` : `${base} on the ${ordMap[spec.monthlyOrdinal]} ${wd}`
    } else if (spec.byMonthDay === -1) {
      body = uk ? `${base} в останній день` : `${base} on the last day`
    } else if (spec.byMonthDay !== undefined) {
      body = uk ? `${base} ${spec.byMonthDay}-го числа` : `${base} on day ${spec.byMonthDay}`
    } else {
      body = base
    }
  } else {
    const base = uk
      ? (interval === 1 ? 'Щороку' : `Кожні ${interval} ${ukPlural(interval, 'рік', 'роки', 'років')}`)
      : (interval === 1 ? 'Every year' : `Every ${interval} years`)
    if (spec.byMonth !== undefined) {
      const monthName = localizedMonthName(spec.byMonth, resolvedLocale)
      if (spec.byMonthDay === -1) body = uk ? `${base} в останній день (${monthName})` : `${base} on the last day of ${monthName}`
      else if (spec.byMonthDay !== undefined) body = uk ? `${base}: ${spec.byMonthDay} (${monthName})` : `${base} on ${monthName} ${spec.byMonthDay}`
      else body = uk ? `${base}: ${monthName}` : `${base} in ${monthName}`
    } else {
      body = base
    }
  }

  if (spec.endMode === 'until' && spec.until && parsePlainDate(spec.until)) {
    const formatted = localizedDate(spec.until, resolvedLocale)
    return uk ? `${body}, до ${formatted}` : `${body}, until ${formatted}`
  }
  if (spec.endMode === 'count' && spec.count && spec.count >= 1) {
    const count = Math.trunc(spec.count)
    return uk
      ? `${body}, ${count} ${ukPlural(count, 'раз', 'рази', 'разів')}`
      : `${body}, ${count === 1 ? '1 time' : `${count} times`}`
  }
  return body
}

function defaultSpecForStart(startDate: CalendarDate): RepeatRuleSpec {
  const dow = REPEAT_WEEKDAYS[isoWeekdayIndex(startDate)]!
  return {
    freq: 'WEEKLY',
    interval: 1,
    byDay: [dow],
    monthlyMode: 'monthday',
    monthlyOrdinal: 1,
    monthlyWeekday: dow,
    byMonthDay: startDate.day,
    byMonth: startDate.month,
    endMode: 'never',
  }
}

/** RFC 5545 RRULE editor state with localized summary and 5-date preview shared by every adapter. */
export class RepeatRuleState {
  noValidate = false
  private readonly id: string
  private options: RepeatRuleOptions
  private internalSpec: RepeatRuleSpec
  private rawInvalid = false
  private lastControlled: string | undefined
  private touched = false
  private status = ''

  constructor(id: string, options: RepeatRuleOptions = {}) {
    this.id = id
    this.options = options
    this.internalSpec = this.hydrate(options.value ?? options.defaultValue)
    this.lastControlled = options.value
    this.sync(options)
  }

  private get locked() { return !!(this.options.disabled || this.options.readOnly) }
  get locale() { return dateLocale(this.options.locale) }
  private get labels(): RepeatRuleLabels {
    const base = isUkrainian(this.locale) ? ukrainianLabels : englishLabels
    return { ...base, ...this.options.labels }
  }
  private get start(): CalendarDate {
    return parsePlainDate(this.options.startDate) ?? currentDate(this.locale, 'gregory')
  }
  private get currentSpec(): RepeatRuleSpec {
    if (this.options.value !== undefined) {
      const parsed = parseRepeatRule(this.options.value)
      return parsed ? this.fillDefaults(parsed) : this.internalSpec
    }
    return this.internalSpec
  }

  get value(): string {
    if (this.rawInvalid) return ''
    return serializeRepeatRule(this.currentSpec)
  }

  sync(options: RepeatRuleOptions): void {
    this.options = options
    if (options.value !== this.lastControlled) {
      this.lastControlled = options.value
      if (options.value !== undefined) {
        const parsed = parseRepeatRule(options.value)
        this.rawInvalid = !!options.value && !parsed
        if (parsed) this.internalSpec = this.fillDefaults(parsed)
      } else {
        this.rawInvalid = false
      }
    }
  }

  setValue(raw: string): void {
    const parsed = parseRepeatRule(raw)
    this.rawInvalid = !!raw && !parsed
    if (parsed) this.internalSpec = this.fillDefaults(parsed)
  }

  updateSpec(patch: Partial<RepeatRuleSpec>): string | undefined {
    if (this.locked) return
    const prev = this.currentSpec
    const next: RepeatRuleSpec = { ...prev, ...patch }
    if (patch.freq && patch.freq !== prev.freq) {
      const defaults = defaultSpecForStart(this.start)
      if (patch.freq === 'WEEKLY' && !next.byDay?.length) next.byDay = defaults.byDay
      if (patch.freq === 'MONTHLY') {
        next.monthlyMode ??= 'monthday'
        next.byMonthDay ??= defaults.byMonthDay
        next.monthlyOrdinal ??= defaults.monthlyOrdinal
        next.monthlyWeekday ??= defaults.monthlyWeekday
      }
      if (patch.freq === 'YEARLY') {
        next.byMonth ??= defaults.byMonth
        next.byMonthDay ??= defaults.byMonthDay
      }
    }
    if (patch.endMode === 'until' && !next.until) {
      next.until = this.start.add({ months: 3 }).toString()
    }
    if (patch.endMode === 'count' && (!next.count || next.count < 1)) {
      next.count = 5
    }
    this.rawInvalid = false
    this.touched = true
    return this.commit(next)
  }

  toggleWeekday(code: RepeatWeekday): string | undefined {
    if (this.locked) return
    const prev = this.currentSpec
    const current = prev.byDay ?? []
    const exists = current.includes(code)
    // Keep at least one weekday selected when toggling off.
    if (exists && current.length <= 1) return
    const byDay = exists ? current.filter(day => day !== code) : sortWeekdays([...current, code])
    return this.updateSpec({ freq: 'WEEKLY', byDay })
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.internalSpec = this.hydrate(this.options.defaultValue)
    this.rawInvalid = false
    this.touched = false
    this.status = ''
  }

  get view(): RepeatRuleView {
    const { errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, firstDayOfWeek } = this.options
    const locale = this.locale
    const labels = this.labels
    const spec = this.currentSpec
    const rrule = this.rawInvalid ? '' : serializeRepeatRule(spec)
    const previewCount = Math.max(1, Math.min(20, this.options.previewCount ?? 5))
    const unavailable = new Set(this.options.unavailableDates ?? [])
    const rawPreview = this.rawInvalid ? [] : nextRepeatOccurrences(spec, this.start.toString(), previewCount)
    const preview: RepeatRulePreviewItem[] = rawPreview.map(iso => ({
      value: iso,
      text: localizedDate(iso, locale),
      unavailable: unavailable.has(iso) || !!this.options.isDateUnavailable?.(iso),
    }))

    // Order weekday buttons by the locale's first weekday.
    const first = startOfWeek(referenceMonday(), locale, firstDayOfWeek)
    const startOffset = isoWeekdayIndex(first)
    const selectedSet = new Set(spec.byDay ?? [])
    const weekdays: RepeatRuleWeekdayOption[] = Array.from({ length: 7 }, (_, index) => {
      const code = REPEAT_WEEKDAYS[(startOffset + index) % 7]!
      return {
        code,
        short: localizedWeekdayName(code, locale, 'short'),
        long: localizedWeekdayName(code, locale, 'long'),
        selected: selectedSet.has(code),
      }
    })

    const months = Array.from({ length: 12 }, (_, index) => ({
      value: index + 1,
      label: localizedMonthName(index + 1, locale),
    }))
    const monthDays = [
      ...Array.from({ length: 31 }, (_, index) => ({ value: index + 1, label: String(index + 1) })),
      { value: -1, label: labels.lastDay },
    ]
    const ordinals: { value: RepeatOrdinal; label: string }[] = [
      { value: 1, label: labels.ordinalFirst },
      { value: 2, label: labels.ordinalSecond },
      { value: 3, label: labels.ordinalThird },
      { value: 4, label: labels.ordinalFourth },
      { value: -1, label: labels.ordinalLast },
    ]

    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const problem = this.locked ? '' : this.problem(spec, labels)
    const validation = problem || (this.options.required && !this.locked && !rrule ? labels.required : '')
    const error = errorMessage || (problem || this.touched || behavior === 'aria' ? validation : '')
    const fieldName = ariaLabel || label
    const part = (name: string) => fieldName ? `${fieldName}: ${name}` : name
    const minDate = parsePlainDate(this.options.min)
    const effectiveMin = minDate && minDate.compare(this.start) > 0 ? minDate : this.start
    const maxDate = parsePlainDate(this.options.max)

    return {
      value: rrule,
      spec,
      sentence: this.rawInvalid ? '' : formatRepeatRule(spec, locale),
      preview,
      previewHeading: labels.previewHeading,
      previewEmpty: labels.previewEmpty,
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
        { value: 'DAILY', label: labels.freqDaily },
        { value: 'WEEKLY', label: labels.freqWeekly },
        { value: 'MONTHLY', label: labels.freqMonthly },
        { value: 'YEARLY', label: labels.freqYearly },
      ],
      weekdays,
      monthlyModes: [
        { value: 'monthday', label: labels.monthlyByDay },
        { value: 'weekday', label: labels.monthlyByWeekday },
      ],
      ordinals,
      monthDays,
      months,
      endModes: [
        { value: 'never', label: labels.endNever },
        { value: 'until', label: labels.endUntil },
        { value: 'count', label: labels.endCount },
      ],
      minUntil: effectiveMin.toString(),
      maxUntil: maxDate?.toString(),
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      customValidity: behavior === 'native' ? validation : '',
      behavior,
      locked: this.locked,
      status: this.status,
    }
  }

  private hydrate(raw?: string): RepeatRuleSpec {
    const parsed = parseRepeatRule(raw)
    this.rawInvalid = !!raw && !parsed
    return parsed ? this.fillDefaults(parsed) : defaultSpecForStart(this.start)
  }

  private fillDefaults(spec: RepeatRuleSpec): RepeatRuleSpec {
    const defaults = defaultSpecForStart(this.start)
    return {
      ...defaults,
      ...spec,
      byDay: spec.byDay ?? defaults.byDay,
      monthlyMode: spec.monthlyMode ?? defaults.monthlyMode,
      monthlyOrdinal: spec.monthlyOrdinal ?? defaults.monthlyOrdinal,
      monthlyWeekday: spec.monthlyWeekday ?? defaults.monthlyWeekday,
      byMonthDay: spec.byMonthDay ?? defaults.byMonthDay,
      byMonth: spec.byMonth ?? defaults.byMonth,
    }
  }

  private problem(spec: RepeatRuleSpec, labels: RepeatRuleLabels): string {
    if (this.rawInvalid) return labels.invalid
    if (!Number.isInteger(spec.interval) || spec.interval < 1) return labels.invalid
    if (spec.freq === 'WEEKLY' && (!spec.byDay || spec.byDay.length === 0)) return labels.weekdaysRequired
    if (spec.endMode === 'count' && (!spec.count || spec.count < 1)) return labels.countInvalid
    if (spec.endMode === 'until') {
      const until = parsePlainDate(spec.until)
      if (!until) return labels.invalid
      if (until.compare(this.start) < 0) return labels.untilBeforeStart
      const min = parsePlainDate(this.options.min)
      const max = parsePlainDate(this.options.max)
      if ((min && until.compare(min) < 0) || (max && until.compare(max) > 0)) return labels.untilOutOfRange
    }
    return ''
  }

  private commit(next: RepeatRuleSpec): string {
    if (this.options.value === undefined) this.internalSpec = next
    const serialized = serializeRepeatRule(next)
    this.status = formatRepeatRule(next, this.locale)
    return serialized
  }
}

export function syncRepeatRule(root: HTMLElement, view: RepeatRuleView): void {
  const set = (selector: string, value: string) => {
    const control = root.querySelector<HTMLInputElement | HTMLSelectElement>(selector)
    if (control && control.value !== value) control.value = value
  }
  set('[data-rr-field="freq"]', view.spec.freq)
  set('[data-rr-field="interval"]', String(view.spec.interval))
  set('[data-rr-field="monthlyMode"]', view.spec.monthlyMode ?? 'monthday')
  set('[data-rr-field="byMonthDay"]', String(view.spec.byMonthDay ?? 1))
  set('[data-rr-field="monthlyOrdinal"]', String(view.spec.monthlyOrdinal ?? 1))
  set('[data-rr-field="monthlyWeekday"]', view.spec.monthlyWeekday ?? 'MO')
  set('[data-rr-field="byMonth"]', String(view.spec.byMonth ?? 1))
  set('[data-rr-field="endMode"]', view.spec.endMode)
  if (view.spec.until !== undefined) set('[data-rr-field="until"]', view.spec.until)
  if (view.spec.count !== undefined) set('[data-rr-field="count"]', String(view.spec.count))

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
    const field = control.dataset.rrField
    if (!field) return
    if (field === 'freq') update(state.updateSpec({ freq: control.value as RepeatFrequency }))
    else if (field === 'interval') {
      const value = Number(control.value)
      if (Number.isInteger(value) && value >= 1 && value <= 999) update(state.updateSpec({ interval: value }))
    } else if (field === 'monthlyMode') update(state.updateSpec({ monthlyMode: control.value as RepeatMonthlyMode }))
    else if (field === 'byMonthDay') update(state.updateSpec({ byMonthDay: Number(control.value) }))
    else if (field === 'monthlyOrdinal') update(state.updateSpec({ monthlyOrdinal: Number(control.value) as RepeatOrdinal }))
    else if (field === 'monthlyWeekday') update(state.updateSpec({ monthlyWeekday: control.value as RepeatWeekday }))
    else if (field === 'byMonth') update(state.updateSpec({ byMonth: Number(control.value) }))
    else if (field === 'endMode') update(state.updateSpec({ endMode: control.value as RepeatEndMode }))
    else if (field === 'until') update(state.updateSpec({ endMode: 'until', until: control.value }))
    else if (field === 'count') {
      const value = Number(control.value)
      if (Number.isInteger(value) && value >= 1) update(state.updateSpec({ endMode: 'count', count: value }))
    }
  }

  root.addEventListener('change', event => {
    const target = event.target
    if ((target instanceof HTMLInputElement || target instanceof HTMLSelectElement) && target.dataset.rrField) {
      handleField(target)
    }
  }, { signal })

  root.addEventListener('input', event => {
    const target = event.target
    if (target instanceof HTMLInputElement && (target.dataset.rrField === 'interval' || target.dataset.rrField === 'count' || target.dataset.rrField === 'until')) {
      handleField(target)
    }
  }, { signal })

  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-rr-weekday]') : null
    if (button && root.contains(button)) {
      update(state.toggleWeekday(button.dataset.rrWeekday as RepeatWeekday))
    }
  }, { signal })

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

  return () => events.abort()
}
