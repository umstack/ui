export interface DatePickerDay {
  date: Date
  key: string
  label: string
  selected: boolean
  today: boolean
  outside: boolean
  disabled: boolean
}

function padDatePart(value: number): string {
  return String(value).padStart(2, '0')
}

export function formatDatePickerValue(date: Date): string {
  return `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}-${padDatePart(date.getDate())}`
}

export function parseDatePickerValue(value?: string): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined
  const year = Number(value.slice(0, 4))
  const month = Number(value.slice(5, 7))
  const day = Number(value.slice(8))
  const parsed = new Date(year, month - 1, day)
  return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day
    ? parsed
    : undefined
}

export function getMonthStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function addDatePickerDays(date: Date, days: number): Date {
  // From midnight each time: where the clock skips midnight, one day starts at 01:00 and the next ones must not.
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function addDatePickerMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1)
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

import { getDateFormatter, getFirstDayOfWeek as resolveFirstDayOfWeek, getNumberFormatter } from './i18n/formatters.js'

const dayIndex: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }

function getFirstDayIndex(locale = 'en'): number {
  return dayIndex[resolveFirstDayOfWeek(locale)] ?? 1
}

export function getDatePickerWeekdayLabels(locale = 'en'): string[] {
  const formatter = getDateFormatter(locale, { weekday: 'short' })
  const first = getFirstDayIndex(locale)
  const base = new Date(2024, 0, 7)
  return Array.from({ length: 7 }, (_, i) => formatter.format(addDatePickerDays(base, (first + i) % 7)))
}

export function getDatePickerMonthTitle(date: Date, locale = 'en'): string {
  return getDateFormatter(locale, { month: 'long', year: 'numeric' }).format(date)
}

export function getDatePickerDays(
  month: Date,
  selected: Date | undefined,
  minDate: Date | undefined,
  maxDate: Date | undefined,
  locale = 'en',
): DatePickerDay[] {
  const first = getFirstDayIndex(locale)
  const numFmt = getNumberFormatter(locale, { useGrouping: false })
  const monthStart = getMonthStart(month)
  const offset = (monthStart.getDay() - first + 7) % 7
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const total = Math.ceil((offset + daysInMonth) / 7) * 7
  const start = addDatePickerDays(monthStart, -offset)
  const today = new Date()
  return Array.from({ length: total }, (_, i) => {
    const date = addDatePickerDays(start, i)
    return {
      date,
      key: formatDatePickerValue(date),
      label: numFmt.format(date.getDate()),
      selected: selected ? isSameDay(date, selected) : false,
      today: isSameDay(date, today),
      outside: date.getMonth() !== month.getMonth(),
      disabled:
        (minDate ? date.getTime() < minDate.getTime() : false) ||
        (maxDate ? date.getTime() > maxDate.getTime() : false),
    }
  })
}

/**
 * What a key does in a date picker whose field cannot be typed in: Down, F4 and Space open the calendar from the field,
 * and Escape closes it. A dialog around the date picker does not see the key, so only the calendar closes.
 */
export function datePickerKeyAction(event: KeyboardEvent, open: boolean): 'open' | 'close' | undefined {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey) return undefined
  const action = open
    ? event.key === 'Escape' ? 'close' : undefined
    : event.target instanceof HTMLInputElement && ['ArrowDown', 'F4', ' '].includes(event.key) ? 'open' : undefined
  if (action) {
    event.preventDefault()
    event.stopPropagation()
  }
  return action
}
