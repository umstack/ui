import { labelTable } from './i18n/labels.js'
import { DateFormatter, endOfMonth, endOfWeek, getWeeksInMonth, isSameMonth, startOfMonth, startOfWeek, toCalendar } from '@internationalized/date'
import type { CalendarDate, DayOfWeek, CalendarIdentifier } from '@internationalized/date'
import { calendarDate, currentDate, dateCalendar, dateLocale, normalizeDateList } from './date.js'
import type { DateConstraints } from './date.js'
import type { I18nContextValue } from './i18n/context.js'

export type CalendarSelectionMode = 'single' | 'multiple'

/** Texts of a calendar with several dates. Replace them to translate the control. */
export interface CalendarLabels {
  /** Number of selected dates, `{count}`. */
  selectedCount: string
  /** The same when `maxSelected` is set, `{count}` and `{max}`. */
  selectedCountOfMax: string
  /** After a date is added, `{date}`. */
  added: string
  /** After a date is removed, `{date}`. */
  removed: string
  /** After a date is refused because `{max}` are selected. */
  limitReached: string
}

const calendarLabels = /* @__PURE__ */ labelTable<CalendarLabels>(({ t }) => ({
  selectedCount: t('calendar.selectedCount', 'Selected dates: {count}'),
  selectedCountOfMax: t('calendar.selectedCountOfMax', 'Selected dates: {count} of {max}'),
  added: t('calendar.added', '{date} added'),
  removed: t('calendar.removed', '{date} removed'),
  limitReached: t('calendar.limitReached', 'no more dates can be added'),
}))

interface CalendarFormatters {
  key: string
  number: Intl.NumberFormat
  weekdayShort: DateFormatter
  weekdayLong: DateFormatter
  fullDate: DateFormatter
  monthYear: DateFormatter
  monthLong: DateFormatter
}

export interface CalendarOptions extends DateConstraints {
  selectionMode?: CalendarSelectionMode
  value?: string
  defaultValue?: string
  values?: readonly string[]
  defaultValues?: readonly string[]
  /** Most dates that can be selected in `multiple` mode. */
  maxSelected?: number
  /** Texts for `multiple` mode. */
  labels?: Partial<CalendarLabels>
  focusedValue?: string
  defaultFocusedValue?: string
  locale?: string
  calendar?: CalendarIdentifier
  firstDayOfWeek?: DayOfWeek
  visibleMonths?: number
  fixedWeeks?: boolean
  i18n?: I18nContextValue
}
export interface CalendarCell {
  value: string
  text: string
  label: string
  selected: boolean
  today: boolean
  outside: boolean
  unavailable: boolean
  disabled: boolean
  focused: boolean
}
export interface CalendarMonth {
  value: string
  title: string
  weekdays: { short: string; long: string }[]
  weeks: CalendarCell[][]
}

export class CalendarState {
  private options: CalendarOptions
  private internalValue: string
  private internalValues: string[]
  private lastValue: string
  private lastValuesKey: string
  private requestedKey: string | undefined
  private lastChange: { label: 'added' | 'removed' | 'limitReached'; date: CalendarDate } | undefined
  private focusDate: CalendarDate
  private view: CalendarDate
  private unavailable = new Set<string>()
  private formatterBundle: CalendarFormatters | undefined
  constructor(options: CalendarOptions = {}) {
    this.options = options
    this.internalValue = options.defaultValue ?? ''
    this.internalValues = normalizeDateList(options.defaultValues)
    this.lastValue = this.value
    this.lastValuesKey = this.values.join(',')
    const initialDate = options.focusedValue ?? options.defaultFocusedValue
      ?? (this.selectionMode === 'multiple' ? this.values[0] : this.value)
    this.focusDate = this.clamp(this.parse(initialDate) ?? currentDate(options.locale ?? options.i18n?.locale, options.calendar))
    this.view = startOfMonth(this.focusDate)
    this.sync(options)
  }
  get selectionMode(): CalendarSelectionMode { return this.options.selectionMode === 'multiple' ? 'multiple' : 'single' }
  get value() { return this.options.value ?? this.internalValue }
  get values(): string[] {
    if (this.selectionMode === 'multiple') {
      return this.options.values !== undefined ? normalizeDateList(this.options.values) : [...this.internalValues]
    }
    const single = this.parse(this.value)?.toString()
    return single ? [single] : []
  }
  /** How many dates are selected and what the last click did, in `multiple` mode. Meant for a live region. */
  get status(): string {
    if (this.selectionMode !== 'multiple') return ''
    const { maxSelected } = this.options
    const labels = calendarLabels(this.options.labels, this.options.i18n)
    const fill = (template: string, date = '') => template
      .replace('{count}', String(this.values.length)).replace('{max}', String(maxSelected)).replace('{date}', () => date)
    const count = fill(maxSelected === undefined ? labels.selectedCount : labels.selectedCountOfMax)
    if (!this.lastChange) return count
    const { label, date } = this.lastChange
    return `${count} · ${fill(labels[label], this.formatters(this.locale, date.calendar.identifier).fullDate.format(date.toDate('UTC')))}`
  }
  get locale() { return dateLocale(this.options.locale ?? this.options.i18n?.locale) }
  get focusedValue() { return this.focusDate.toString() }
  get month() { return this.view.month }
  get year() { return this.view.year }
  get monthsInYear() { return this.view.calendar.getMonthsInYear(this.view) }
  get yearsInEra() { return this.view.calendar.getYearsInEra(this.view) }
  get visibleMonths() { return Math.min(12, Math.max(1, Math.floor(this.options.visibleMonths || 1))) }
  get previousDisabled() {
    const min = this.parse(this.options.min)
    return !!this.options.disabled || !!min && endOfMonth(this.view.subtract({ months: 1 })).compare(min) < 0
  }
  get nextDisabled() {
    const max = this.parse(this.options.max)
    return !!this.options.disabled || !!max && this.view.add({ months: this.visibleMonths }).compare(max) > 0
  }
  sync(options: CalendarOptions) {
    const oldLocale = this.locale
    const oldCalendar = this.options.calendar
    this.options = options
    this.unavailable = new Set(options.unavailableDates)
    if (oldLocale !== this.locale || oldCalendar !== options.calendar) {
      const calendar = dateCalendar(this.locale, options.calendar)
      this.focusDate = toCalendar(this.focusDate, calendar)
      this.view = startOfMonth(toCalendar(this.view, calendar))
    }
    const controlledFocus = this.parse(options.focusedValue)
    const valuesKey = this.values.join(',')
    if (controlledFocus) this.focusDate = this.clamp(controlledFocus)
    // The owner accepting a click keeps the clicked date in view. Another list opens at its first date.
    else if (this.selectionMode === 'multiple' && valuesKey !== this.lastValuesKey && valuesKey !== this.requestedKey) {
      this.lastChange = undefined
      const first = this.values[0]
      this.focusDate = this.clamp(this.parse(first) ?? this.focusDate)
    } else if (this.value !== this.lastValue) this.focusDate = this.clamp(this.parse(this.value) ?? this.focusDate)
    else this.focusDate = this.clamp(this.focusDate)
    if (valuesKey !== this.lastValuesKey) this.requestedKey = undefined
    this.lastValue = this.value
    this.lastValuesKey = valuesKey
    this.ensureVisible()
  }
  setValue(value: string) {
    this.internalValue = value
    const date = this.parse(value)
    if (date) this.focusDate = this.clamp(date)
    this.ensureVisible()
  }
  setValues(values: readonly string[]) {
    this.internalValues = normalizeDateList(values)
    this.lastChange = undefined
    this.lastValuesKey = this.values.join(',')
    const first = this.internalValues[0]
    const date = first ? this.parse(first) : undefined
    if (date) this.focusDate = this.clamp(date)
    this.ensureVisible()
  }
  reset() {
    this.setValue(this.options.value ?? this.options.defaultValue ?? '')
    this.setValues(this.options.values ?? this.options.defaultValues ?? [])
  }
  focus(value: string) {
    const date = this.parse(value)
    if (!date) return
    this.focusDate = this.clamp(date)
    this.ensureVisible()
  }
  select(value: string): string | undefined {
    const date = this.parse(value)
    if (this.selectionMode === 'multiple') return this.toggle(value) && date?.toString()
    if (!date || this.options.disabled || this.options.readOnly || this.isDisabled(date) || this.isUnavailable(date.toString())) return
    this.focusDate = date
    if (this.options.value === undefined) this.internalValue = date.toString()
    this.ensureVisible()
    return date.toString()
  }
  /**
   * Toggles one date in `multiple` mode and returns the sorted ISO list, or `undefined` when blocked. A selected date
   * can always be removed, also when it has become unavailable. Render after every call: `status` can change too.
   */
  toggle(value: string): string[] | undefined {
    const date = this.parse(value)
    const iso = date ? toCalendar(date, dateCalendar('en-US', 'gregory')).toString() : undefined
    if (!date || !iso || this.options.disabled || this.options.readOnly) return
    const current = this.values
    const exists = current.includes(iso)
    if (!exists && (this.isDisabled(date) || this.isUnavailable(iso))) return
    if (!exists && this.options.maxSelected !== undefined && current.length >= this.options.maxSelected) {
      this.lastChange = { label: 'limitReached', date }
      return
    }
    const next = exists ? current.filter(item => item !== iso) : normalizeDateList([...current, iso])
    this.focusDate = date
    this.lastChange = { label: exists ? 'removed' : 'added', date }
    if (this.options.values === undefined) {
      this.internalValues = next
      this.lastValuesKey = next.join(',')
    } else this.requestedKey = next.join(',')
    this.ensureVisible()
    return next
  }
  page(direction: -1 | 1) {
    if (direction < 0 ? this.previousDisabled : this.nextDisabled) return
    this.view = startOfMonth(this.clamp(this.view.add({ months: direction * this.visibleMonths })))
    this.focusDate = this.clamp(this.view.set({ day: this.focusDate.day }))
  }
  setMonthYear(month: number, year: number) {
    if (this.options.disabled || !Number.isInteger(month) || !Number.isInteger(year)) return
    this.focusDate = this.clamp(this.focusDate.set({ year, month }))
    this.view = startOfMonth(this.focusDate)
  }
  private formatters(locale: string, calendarId: string): CalendarFormatters {
    const key = `${locale}|${calendarId}`
    if (this.formatterBundle?.key === key) return this.formatterBundle
    const base = { calendar: calendarId, timeZone: 'UTC' } as const
    this.formatterBundle = {
      key,
      number: new Intl.NumberFormat(locale, { useGrouping: false }),
      weekdayShort: new DateFormatter(locale, { weekday: 'short', ...base }),
      weekdayLong: new DateFormatter(locale, { weekday: 'long', ...base }),
      fullDate: new DateFormatter(locale, { dateStyle: 'full', ...base }),
      monthYear: new DateFormatter(locale, { month: 'long', year: 'numeric', ...base }),
      monthLong: new DateFormatter(locale, { month: 'long', ...base }),
    }
    return this.formatterBundle
  }
  monthLabel(month: number) {
    const date = this.view.set({ month })
    return this.formatters(this.locale, date.calendar.identifier).monthLong.format(date.toDate('UTC'))
  }
  key(key: string, shift = false, rtl = false): boolean {
    if (this.options.disabled) return false
    let date = this.focusDate
    if (key === 'ArrowLeft') date = date.add({ days: rtl ? 1 : -1 })
    else if (key === 'ArrowRight') date = date.add({ days: rtl ? -1 : 1 })
    else if (key === 'ArrowUp') date = date.subtract({ days: 7 })
    else if (key === 'ArrowDown') date = date.add({ days: 7 })
    else if (key === 'Home') date = startOfWeek(date, this.locale, this.options.firstDayOfWeek)
    else if (key === 'End') date = endOfWeek(date, this.locale, this.options.firstDayOfWeek)
    else if (key === 'PageUp') date = date.subtract(shift ? { years: 1 } : { months: 1 })
    else if (key === 'PageDown') date = date.add(shift ? { years: 1 } : { months: 1 })
    else return false
    this.focusDate = this.clamp(date)
    this.ensureVisible()
    return true
  }
  get months(): CalendarMonth[] {
    const locale = this.locale
    const today = currentDate(locale, this.options.calendar).toString()
    const multiple = this.selectionMode === 'multiple'
    const selected = multiple ? undefined : this.parse(this.value)?.toString()
    const selectedSet = multiple ? new Set(this.values.map(item => this.parse(item)?.toString()).filter(Boolean)) : undefined
    const focused = this.focusedValue
    const min = this.parse(this.options.min)
    const max = this.parse(this.options.max)
    const fmt = this.formatters(locale, this.view.calendar.identifier)
    return Array.from({ length: this.visibleMonths }, (_, monthIndex) => {
      const month = this.view.add({ months: monthIndex })
      const first = startOfWeek(month, locale, this.options.firstDayOfWeek)
      const count = this.options.fixedWeeks ? 6 : getWeeksInMonth(month, locale, this.options.firstDayOfWeek)
      const weekdays = Array.from({ length: 7 }, (_, index) => {
        const utc = first.add({ days: index }).toDate('UTC')
        return { short: fmt.weekdayShort.format(utc), long: fmt.weekdayLong.format(utc) }
      })
      const weeks = Array.from({ length: count }, (_, week) => Array.from({ length: 7 }, (_, day): CalendarCell => {
        const date = first.add({ days: week * 7 + day })
        const value = date.toString()
        const outside = !isSameMonth(date, month)
        return {
          value, text: fmt.number.format(date.day), label: fmt.fullDate.format(date.toDate('UTC')),
          selected: multiple ? selectedSet!.has(value) : value === selected, today: value === today, outside,
          disabled: !!this.options.disabled || !!min && date.compare(min) < 0 || !!max && date.compare(max) > 0,
          // A selected date can be removed, so it is not a blocked one.
          unavailable: this.isUnavailable(value) && !(multiple && selectedSet!.has(value)),
          focused: value === focused && !outside,
        }
      }))
      return { value: month.toString(), title: fmt.monthYear.format(month.toDate('UTC')), weekdays, weeks }
    })
  }
  private parse(value?: string) { return calendarDate(value, this.locale, this.options.calendar) }
  private clamp(date: CalendarDate) {
    const min = this.parse(this.options.min)
    const max = this.parse(this.options.max)
    if (min && date.compare(min) < 0) return min
    if (max && date.compare(max) > 0) return max
    return date
  }
  private isDisabled(date: CalendarDate) {
    const min = this.parse(this.options.min)
    const max = this.parse(this.options.max)
    return !!min && date.compare(min) < 0 || !!max && date.compare(max) > 0
  }
  private isUnavailable(value: string) { return this.unavailable.has(value) || !!this.options.isDateUnavailable?.(value) }
  private ensureVisible() {
    if (this.focusDate.compare(this.view) < 0) this.view = startOfMonth(this.focusDate)
    else if (this.focusDate.compare(this.view.add({ months: this.visibleMonths })) >= 0) this.view = startOfMonth(this.focusDate.subtract({ months: this.visibleMonths - 1 }))
  }
}
