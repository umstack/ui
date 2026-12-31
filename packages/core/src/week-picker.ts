import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { CalendarDate, DateFormatter, endOfMonth, endOfWeek, getWeeksInMonth, isSameMonth, startOfMonth, startOfWeek } from '@internationalized/date'
import type { DayOfWeek } from '@internationalized/date'
import { mergeAriaIds } from './a11y.js'
import { calendarDate, compareIsoWeeks, currentDate, dateLocale, dateToIsoWeek, isoWeekDates, isoWeekdayIndex, isoWeekStart, parseIsoWeek } from './date.js'
import { isRtl } from './direction.js'
import { connectFieldLifecycle, redirectProxyFocus } from './field-lifecycle.js'
import type { ValidationBehavior } from './types.js'

/** Every string the week picker adds. Replace them to translate the control. */
export interface WeekPickerLabels {
  field: string
  previousMonth: string
  nextMonth: string
  weekHeader: string
  weekShort: string
  weekLabel: string
  clear: string
  required: string
  invalid: string
  min: string
  max: string
  unavailable: string
  selected: string
  cleared: string
}

export interface WeekPickerOptions {
  /** Controlled ISO 8601 week (`YYYY-Www`) or empty string. */
  value?: string
  defaultValue?: string
  /** Focused date (`YYYY-MM-DD`) or ISO week (`YYYY-Www`). */
  focusedValue?: string
  defaultFocusedValue?: string
  /** Inclusive lower bound (`YYYY-Www` or `YYYY-MM-DD`). */
  min?: string
  /** Inclusive upper bound (`YYYY-Www` or `YYYY-MM-DD`). */
  max?: string
  unavailableWeeks?: readonly string[]
  isWeekUnavailable?: (week: string) => boolean
  /** Today as `YYYY-MM-DD`. Pass the same date on the server and the client when the picker opens without a value. */
  today?: string
  locale?: string
  /**
   * First column of the grid. Monday by default for every locale, because ISO weeks start on Monday and then a row
   * is exactly one week. With another day a week covers parts of two rows.
   */
  firstDayOfWeek?: DayOfWeek
  fixedWeeks?: boolean
  clearable?: boolean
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
  labels?: Partial<WeekPickerLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

export interface WeekPickerDayCell {
  date: string
  week: string
  text: string
  label: string
  selected: boolean
  today: boolean
  outside: boolean
  disabled: boolean
  unavailable: boolean
  focused: boolean
}

export interface WeekPickerRow {
  week: string
  weekNumber: number
  weekText: string
  weekLabel: string
  selected: boolean
  disabled: boolean
  unavailable: boolean
  days: WeekPickerDayCell[]
}

export interface WeekPickerView {
  value: string
  summary: string
  title: string
  groupLabel: string | undefined
  previousMonthLabel: string
  nextMonthLabel: string
  previousDisabled: boolean
  nextDisabled: boolean
  weekHeader: string
  clearLabel: string
  canClear: boolean
  weekdays: { short: string; long: string }[]
  rows: WeekPickerRow[]
  describedBy: string | undefined
  error: string
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  status: string
}

export interface WeekPickerBinding {
  onValueChange(value: string): void
  onFocusChange?(date: string): void
  render(): void
}

const weekPickerLabels = /* @__PURE__ */ labelTable<WeekPickerLabels>(({ t }) => ({
  field: t('weekPicker.field', 'Week'),
  previousMonth: t('weekPicker.previousMonth', 'Previous month'),
  nextMonth: t('weekPicker.nextMonth', 'Next month'),
  weekHeader: t('weekPicker.weekHeader', 'Wk'),
  weekShort: t('weekPicker.weekShort', 'W{week}'),
  weekLabel: t('weekPicker.weekLabel', 'Week {week}, {year} ({range})'),
  clear: t('weekPicker.clear', 'Clear week'),
  required: t('weekPicker.required', 'Please select a week.'),
  invalid: t('weekPicker.invalid', 'Enter a valid ISO week.'),
  min: t('weekPicker.min', 'Week must be on or after {min}.'),
  max: t('weekPicker.max', 'Week must be on or before {max}.'),
  unavailable: t('weekPicker.unavailable', 'This week is unavailable. Choose another week.'),
  selected: t('weekPicker.selected', 'Selected {summary}'),
  cleared: t('weekPicker.cleared', 'Selection cleared'),
}))

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (token, name: string) => values[name] ?? token)
}

interface WeekFormatters {
  locale: string
  number: Intl.NumberFormat
  weekdayShort: DateFormatter
  weekdayLong: DateFormatter
  monthYear: DateFormatter
  shortDate: DateFormatter
  fullDate: DateFormatter
}

/** ISO 8601 week picker shared by every adapter. */
export class WeekPickerState {
  noValidate = false
  /** Set on connect. Before that today is not marked, because the date on the server may be another one. */
  connected = false
  private readonly id: string
  private options: WeekPickerOptions
  private internalValue: string
  private lastValue: string
  private requested: string | undefined
  private focusDate: CalendarDate
  private viewMonth: CalendarDate
  private unavailable = new Set<string>()
  private touched = false
  private status = ''
  private cachedFormatters: WeekFormatters | undefined

  constructor(id: string, options: WeekPickerOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = this.normalizeWeek(options.defaultValue)
    this.lastValue = this.rawValue
    const initial = this.parseFocus(options.focusedValue ?? options.defaultFocusedValue ?? this.rawValue)
      ?? calendarDate(options.today, 'en-US', 'gregory') ?? currentDate(options.locale ?? options.i18n?.locale, 'gregory')
    this.focusDate = this.clampDate(initial)
    this.viewMonth = startOfMonth(this.focusDate)
    this.sync(options)
  }

  private get rawValue() { return this.options.value !== undefined ? this.normalizeWeek(this.options.value) : this.internalValue }
  private get locked() { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): WeekPickerLabels { return weekPickerLabels(this.options.labels, this.options.i18n) }
  get locale() { return dateLocale(this.options.locale ?? this.options.i18n?.locale) }
  private get firstDay(): DayOfWeek { return this.options.firstDayOfWeek ?? 'mon' }
  get value() { return this.rawValue }
  get focusedValue() { return this.focusDate.toString() }

  sync(options: WeekPickerOptions): void {
    this.options = options
    this.unavailable = new Set((options.unavailableWeeks ?? []).map(item => this.normalizeWeek(item)).filter(Boolean))
    const controlledFocus = this.parseFocus(options.focusedValue)
    if (controlledFocus) {
      this.focusDate = this.clampDate(controlledFocus)
    } else if (this.rawValue !== this.lastValue && this.rawValue !== this.requested) {
      const start = this.parseFocus(this.rawValue)
      if (start) this.focusDate = this.clampDate(start)
    } else {
      this.focusDate = this.clampDate(this.focusDate)
    }
    if (this.rawValue !== this.lastValue) this.requested = undefined
    this.lastValue = this.rawValue
    this.ensureVisible()
  }

  setValue(value: string): void {
    const normalized = this.normalizeWeek(value)
    this.internalValue = normalized
    this.lastValue = this.rawValue
    const start = this.parseFocus(normalized)
    if (start) this.focusDate = this.clampDate(start)
    this.ensureVisible()
  }

  focus(value: string): boolean {
    const parsed = this.parseFocus(value)
    if (!parsed) return false
    const next = this.clampDate(parsed)
    if (next.compare(this.focusDate) === 0) return false
    this.focusDate = next
    this.ensureVisible()
    return true
  }

  page(direction: -1 | 1): boolean {
    if (direction < 0 ? this.previousDisabled : this.nextDisabled) return false
    this.viewMonth = startOfMonth(this.clampDate(this.viewMonth.add({ months: direction })))
    this.focusDate = this.clampDate(this.viewMonth.set({ day: this.focusDate.day }))
    return true
  }

  selectWeek(weekValue: string, anchorDate?: string): string | undefined {
    const parsed = parseIsoWeek(weekValue)
    if (!parsed || this.locked || this.isOutOfRange(parsed.value) || this.isUnavailable(parsed.value)) return
    const days = isoWeekDates(parsed.isoYear, parsed.week)
    // A week can start in the previous month. Stay on a day of the month in view, so the grid does not jump.
    this.focusDate = days.find(day => day.toString() === anchorDate)
      ?? days.find(day => isSameMonth(day, this.viewMonth)) ?? days[3]!
    this.touched = true
    if (this.options.value === undefined) {
      this.internalValue = parsed.value
      this.lastValue = parsed.value
    } else this.requested = parsed.value
    this.ensureVisible()
    this.status = fill(this.labels.selected, { summary: this.weekSummary(parsed.value) })
    return parsed.value
  }

  clear(): string | undefined {
    if (this.locked || !this.rawValue) return
    this.touched = true
    if (this.options.value === undefined) {
      this.internalValue = ''
      this.lastValue = ''
    }
    this.status = this.labels.cleared
    return ''
  }

  key(key: string, shift = false, rtl = false): boolean {
    if (this.options.disabled) return false
    let date = this.focusDate
    if (key === 'ArrowLeft') date = date.add({ days: rtl ? 1 : -1 })
    else if (key === 'ArrowRight') date = date.add({ days: rtl ? -1 : 1 })
    else if (key === 'ArrowUp') date = date.subtract({ days: 7 })
    else if (key === 'ArrowDown') date = date.add({ days: 7 })
    else if (key === 'Home') date = startOfWeek(date, this.locale, this.firstDay)
    else if (key === 'End') date = endOfWeek(date, this.locale, this.firstDay)
    else if (key === 'PageUp') date = date.subtract(shift ? { years: 1 } : { months: 1 })
    else if (key === 'PageDown') date = date.add(shift ? { years: 1 } : { months: 1 })
    else return false
    this.focusDate = this.clampDate(date)
    this.ensureVisible()
    return true
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.internalValue = this.normalizeWeek(this.options.defaultValue)
    this.lastValue = this.rawValue
    const fallback = this.parseFocus(this.rawValue || this.options.defaultFocusedValue)
    if (fallback) {
      this.focusDate = this.clampDate(fallback)
      this.viewMonth = startOfMonth(this.focusDate)
    }
    this.touched = false
    this.status = ''
  }

  get previousDisabled(): boolean {
    const minDate = this.minDate
    return !!this.options.disabled || (!!minDate && endOfMonth(this.viewMonth.subtract({ months: 1 })).compare(minDate) < 0)
  }

  get nextDisabled(): boolean {
    const maxDate = this.maxDate
    return !!this.options.disabled || (!!maxDate && this.viewMonth.add({ months: 1 }).compare(maxDate) > 0)
  }

  get view(): WeekPickerView {
    const { errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required, clearable } = this.options
    const locale = this.locale
    const labels = this.labels
    const fmt = this.formatters()
    const today = calendarDate(this.options.today, 'en-US', 'gregory') ?? (this.connected ? currentDate(locale, 'gregory') : undefined)
    const todayIso = today?.toString()
    const focusedIso = this.focusDate.toString()
    const month = this.viewMonth
    const first = startOfWeek(month, locale, this.firstDay)
    const count = this.options.fixedWeeks ? 6 : getWeeksInMonth(month, locale, this.firstDay)
    const weekdays = Array.from({ length: 7 }, (_, index) => {
      const utc = first.add({ days: index }).toDate('UTC')
      return { short: fmt.weekdayShort.format(utc), long: fmt.weekdayLong.format(utc) }
    })

    const rows: WeekPickerRow[] = Array.from({ length: count }, (_, rowIndex) => {
      const rawDays = Array.from({ length: 7 }, (_, col) => first.add({ days: rowIndex * 7 + col }))
      // A row that does not start on Monday is numbered by its Thursday, like the ISO week it shares most days with.
      const thursday = rawDays.find(day => isoWeekdayIndex(day) === 3) ?? rawDays[3]!
      const rowIso = dateToIsoWeek(thursday)!
      const rowDisabled = !!this.options.disabled || this.isOutOfRange(rowIso.value)
      const rowUnavailable = this.isUnavailable(rowIso.value)
      const days: WeekPickerDayCell[] = rawDays.map(date => {
        const iso = date.toString()
        const dayWeek = dateToIsoWeek(date)!
        const outside = !isSameMonth(date, month)
        const disabled = !!this.options.disabled || this.isOutOfRange(dayWeek.value)
        return {
          date: iso,
          week: dayWeek.value,
          text: fmt.number.format(date.day),
          label: `${fmt.fullDate.format(date.toDate('UTC'))} (${fill(labels.weekShort, { week: String(dayWeek.week) })})`,
          selected: dayWeek.value === this.rawValue,
          today: iso === todayIso,
          outside,
          disabled,
          unavailable: this.isUnavailable(dayWeek.value),
          focused: iso === focusedIso && !outside,
        }
      })
      return {
        week: rowIso.value,
        weekNumber: rowIso.week,
        weekText: fmt.number.format(rowIso.week),
        weekLabel: fill(labels.weekLabel, {
          week: String(rowIso.week),
          year: String(rowIso.isoYear),
          range: this.formatRange(rowIso.isoYear, rowIso.week),
        }),
        selected: rowIso.value === this.rawValue,
        disabled: rowDisabled,
        unavailable: rowUnavailable,
        days,
      }
    })

    // Ensure at least one enabled day in the grid has tabIndex 0 when focusDate falls outside current view.
    if (!rows.some(row => row.days.some(day => day.focused && !day.disabled))) {
      const fallback = rows.flatMap(row => row.days).find(day => !day.disabled && !day.outside)
        ?? rows.flatMap(row => row.days).find(day => !day.disabled)
      if (fallback) fallback.focused = true
    }

    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const problem = this.locked ? '' : this.problem(labels)
    const validation = problem || (required && !this.locked && !this.rawValue ? labels.required : '')
    const error = errorMessage || (this.touched || behavior === 'aria' ? validation : '')
    const fieldName = ariaLabel || label
    const part = (name: string) => fieldName ? `${fieldName}: ${name}` : name

    return {
      value: this.rawValue,
      summary: this.rawValue ? this.weekSummary(this.rawValue) : '',
      title: fmt.monthYear.format(month.toDate('UTC')),
      groupLabel: ariaLabelledby ? undefined : fieldName || labels.field,
      previousMonthLabel: part(labels.previousMonth),
      nextMonthLabel: part(labels.nextMonth),
      previousDisabled: this.previousDisabled,
      nextDisabled: this.nextDisabled,
      weekHeader: labels.weekHeader,
      clearLabel: part(labels.clear),
      canClear: !!clearable && !!this.rawValue && !this.locked,
      weekdays,
      rows,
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

  private get minWeek(): string | undefined { return this.normalizeWeek(this.options.min) || undefined }
  private get maxWeek(): string | undefined { return this.normalizeWeek(this.options.max) || undefined }
  private get minDate(): CalendarDate | undefined {
    const week = parseIsoWeek(this.minWeek)
    return week ? isoWeekStart(week.isoYear, week.week) : undefined
  }
  private get maxDate(): CalendarDate | undefined {
    const week = parseIsoWeek(this.maxWeek)
    const start = week ? isoWeekStart(week.isoYear, week.week) : undefined
    return start ? start.add({ days: 6 }) : undefined
  }

  private normalizeWeek(value?: string): string {
    return parseIsoWeek(value)?.value ?? ''
  }

  private parseFocus(value?: string): CalendarDate | undefined {
    if (!value) return
    const week = parseIsoWeek(value)
    // Thursday always falls in the ISO week's canonical year and primary month.
    if (/^\d{4}-W\d{2}$/.test(value.trim()) && week) return isoWeekStart(week.isoYear, week.week)?.add({ days: 3 })
    return calendarDate(value, 'en-US', 'gregory')
  }

  private clampDate(date: CalendarDate): CalendarDate {
    const min = this.minDate
    const max = this.maxDate
    if (min && date.compare(min) < 0) return min
    if (max && date.compare(max) > 0) return max
    return date
  }

  private isOutOfRange(week: string): boolean {
    const min = this.minWeek
    const max = this.maxWeek
    return (!!min && compareIsoWeeks(week, min)! < 0) || (!!max && compareIsoWeeks(week, max)! > 0)
  }

  private isUnavailable(week: string): boolean {
    return this.unavailable.has(week) || !!this.options.isWeekUnavailable?.(week)
  }

  private ensureVisible(): void {
    if (this.focusDate.compare(this.viewMonth) < 0 || !isSameMonth(this.focusDate, this.viewMonth)) {
      this.viewMonth = startOfMonth(this.focusDate)
    }
  }

  private formatRange(isoYear: number, week: number): string {
    const dates = isoWeekDates(isoYear, week)
    if (dates.length < 7) return ''
    const fmt = this.formatters().shortDate
    return `${fmt.format(dates[0]!.toDate('UTC'))} – ${fmt.format(dates[6]!.toDate('UTC'))}`
  }

  private weekSummary(weekValue: string): string {
    const parsed = parseIsoWeek(weekValue)
    if (!parsed) return weekValue
    const range = this.formatRange(parsed.isoYear, parsed.week)
    return range ? `${parsed.value} · ${range}` : parsed.value
  }

  private problem(labels: WeekPickerLabels): string {
    const raw = this.options.value ?? this.internalValue
    if (!raw) return ''
    const parsed = parseIsoWeek(raw)
    if (!parsed) return labels.invalid
    const min = this.minWeek
    const max = this.maxWeek
    if (min && compareIsoWeeks(parsed.value, min)! < 0) return fill(labels.min, { min })
    if (max && compareIsoWeeks(parsed.value, max)! > 0) return fill(labels.max, { max })
    if (this.isUnavailable(parsed.value)) return labels.unavailable
    return ''
  }

  private formatters(): WeekFormatters {
    const locale = this.locale
    if (this.cachedFormatters?.locale !== locale) {
      const base = { calendar: 'gregory', timeZone: 'UTC' } as const
      this.cachedFormatters = {
        locale,
        number: new Intl.NumberFormat(locale, { useGrouping: false }),
        weekdayShort: new DateFormatter(locale, { weekday: 'short', ...base }),
        weekdayLong: new DateFormatter(locale, { weekday: 'long', ...base }),
        monthYear: new DateFormatter(locale, { month: 'long', year: 'numeric', ...base }),
        shortDate: new DateFormatter(locale, { month: 'short', day: 'numeric', year: 'numeric', ...base }),
        fullDate: new DateFormatter(locale, { dateStyle: 'full', ...base }),
      }
    }
    return this.cachedFormatters
  }
}

export function syncWeekPicker(root: HTMLElement, view: WeekPickerView): void {
  const hidden = root.querySelector<HTMLInputElement>('.week-picker-value')
  if (hidden && hidden.value !== view.value) hidden.value = view.value
  const proxy = root.querySelector<HTMLInputElement>('.week-picker-proxy')
  if (proxy) {
    if (proxy.value !== view.value) proxy.value = view.value
    proxy.setCustomValidity(view.customValidity)
  }
}

export function connectWeekPicker(root: HTMLElement, state: WeekPickerState, binding: WeekPickerBinding): () => void {
  const events = new AbortController()
  const { signal } = events
  const focusActive = () => {
    queueMicrotask(() => {
      if (!signal.aborted) root.querySelector<HTMLButtonElement>('[data-week-date][tabindex="0"]')?.focus()
    })
  }
  const update = (options?: { value?: string; focus?: boolean; notifyFocus?: boolean }) => {
    syncWeekPicker(root, state.view)
    if (options?.value !== undefined) binding.onValueChange(options.value)
    if (options?.notifyFocus) binding.onFocusChange?.(state.focusedValue)
    binding.render()
    if (options?.focus) focusActive()
  }

  root.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null
    if (!target) return
    const dayBtn = target.closest<HTMLButtonElement>('button[data-week-date]')
    if (dayBtn && root.contains(dayBtn)) {
      const selected = state.selectWeek(dayBtn.dataset.week!, dayBtn.dataset.weekDate)
      if (selected !== undefined) update({ value: selected, focus: root.contains(document.activeElement) })
      return
    }
    const weekBtn = target.closest<HTMLButtonElement>('button[data-week-row]')
    if (weekBtn && root.contains(weekBtn)) {
      const selected = state.selectWeek(weekBtn.dataset.weekRow!)
      if (selected !== undefined) update({ value: selected })
      return
    }
    const nav = target.closest<HTMLButtonElement>('[data-week-nav]')
    if (nav && root.contains(nav)) {
      if (state.page(nav.dataset.weekNav === '-1' ? -1 : 1)) update({ notifyFocus: true })
      return
    }
    const clear = target.closest<HTMLButtonElement>('[data-week-clear]')
    if (clear && root.contains(clear)) {
      const cleared = state.clear()
      if (cleared !== undefined) update({ value: cleared, focus: true })
    }
  }, { signal })

  root.addEventListener('keydown', event => {
    if (!(event.target instanceof HTMLElement) || !event.target.hasAttribute('data-week-date')) return
    const rtl = (event.key === 'ArrowLeft' || event.key === 'ArrowRight') && isRtl(root)
    if (state.key(event.key, event.shiftKey, rtl)) {
      event.preventDefault()
      update({ focus: true, notifyFocus: true })
    }
  }, { signal })

  root.addEventListener('focusin', event => {
    const date = (event.target as HTMLElement | null)?.dataset.weekDate
    if (date && date !== state.focusedValue && state.focus(date)) {
      for (const button of root.querySelectorAll<HTMLButtonElement>('[data-week-date]')) {
        button.tabIndex = button === event.target ? 0 : -1
      }
      binding.onFocusChange?.(state.focusedValue)
    }
  }, { signal })

  redirectProxyFocus(root, '.week-picker-proxy', signal, () => root.querySelector<HTMLElement>('[data-week-date][tabindex="0"]'))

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
    binding.render()
  }

  return () => events.abort()
}
