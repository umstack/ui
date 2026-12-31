import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { CalendarDate, DateFormatter } from '@internationalized/date'
import { mergeAriaIds } from './a11y.js'
import { addYearMonths, calendarDate, compareYearMonth, currentDate, dateLocale, formatYearMonth, parseYearMonth } from './date.js'
import { isRtl } from './direction.js'
import { connectFieldLifecycle, redirectProxyFocus } from './field-lifecycle.js'
import type { ValidationBehavior } from './types.js'

/** Every string the month picker adds. Replace them to translate the control. */
export interface MonthPickerLabels {
  field: string
  previousYear: string
  nextYear: string
  year: string
  clear: string
  required: string
  invalid: string
  min: string
  max: string
  unavailable: string
  selected: string
  cleared: string
}

export interface MonthPickerOptions {
  /** Controlled ISO year-month `YYYY-MM`, or empty string. */
  value?: string
  defaultValue?: string
  /** Focused ISO year-month `YYYY-MM` (controlled). */
  focusedValue?: string
  defaultFocusedValue?: string
  /** Inclusive lower bound (`YYYY-MM` or `YYYY-MM-DD`). */
  min?: string
  /** Inclusive upper bound (`YYYY-MM` or `YYYY-MM-DD`). */
  max?: string
  unavailableMonths?: readonly string[]
  isMonthUnavailable?: (value: string) => boolean
  /** Today as `YYYY-MM-DD`. Pass the same date on the server and the client when the picker opens without a value. */
  today?: string
  locale?: string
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
  labels?: Partial<MonthPickerLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

export interface MonthPickerCell {
  value: string
  month: number
  text: string
  label: string
  selected: boolean
  current: boolean
  disabled: boolean
  unavailable: boolean
  focused: boolean
}

export interface MonthPickerView {
  value: string
  year: number
  minYear: number
  maxYear: number
  previousDisabled: boolean
  nextDisabled: boolean
  gridLabel: string
  groupLabel: string | undefined
  previousYearLabel: string
  nextYearLabel: string
  yearLabel: string
  clearLabel: string
  canClear: boolean
  rows: MonthPickerCell[][]
  describedBy: string | undefined
  error: string
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  status: string
}

export interface MonthPickerBinding {
  onValueChange(value: string): void
  onFocusChange?(value: string): void
  render(): void
}

const monthPickerLabels = /* @__PURE__ */ labelTable<MonthPickerLabels>(({ t }) => ({
  field: t('monthPicker.field', 'Month and year'),
  previousYear: t('monthPicker.previousYear', 'Previous year'),
  nextYear: t('monthPicker.nextYear', 'Next year'),
  year: t('monthPicker.year', 'Year'),
  clear: t('monthPicker.clear', 'Clear month'),
  required: t('monthPicker.required', 'Please select a month.'),
  invalid: t('monthPicker.invalid', 'Enter a valid month.'),
  min: t('monthPicker.min', 'Month must be on or after {min}.'),
  max: t('monthPicker.max', 'Month must be on or before {max}.'),
  unavailable: t('monthPicker.unavailable', 'This month is unavailable. Choose another month.'),
  selected: t('monthPicker.selected', 'Selected {month}'),
  cleared: t('monthPicker.cleared', 'Selection cleared'),
}))

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (token, name: string) => values[name] ?? token)
}

interface MonthFormatters {
  locale: string
  shortMonth: DateFormatter
  longMonthYear: DateFormatter
}

/** Month-and-year grid state, keyboard navigation, and form validation shared by every adapter. */
export class MonthPickerState {
  noValidate = false
  /** Set on connect. Before that the current month is not marked, because the date on the server may be another one. */
  connected = false
  private readonly id: string
  private options: MonthPickerOptions
  private internalValue: string
  private lastValue: string
  private focused: string
  private viewYear: number
  private unavailable = new Set<string>()
  private touched = false
  private status = ''
  private cachedFormatters: MonthFormatters | undefined

  constructor(id: string, options: MonthPickerOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = this.normalize(options.defaultValue)
    this.lastValue = this.rawValue
    const today = calendarDate(options.today, 'en-US', 'gregory') ?? currentDate(options.locale ?? options.i18n?.locale, 'gregory')
    const todayYm = formatYearMonth(today.year, today.month)
    const initialFocus = this.normalize(options.focusedValue ?? options.defaultFocusedValue ?? this.rawValue) || todayYm
    this.focused = this.clamp(initialFocus)
    this.viewYear = parseYearMonth(this.focused)!.year
    this.sync(options)
  }

  private get rawValue() { return this.options.value !== undefined ? this.normalize(this.options.value) : this.internalValue }
  private get locked() { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): MonthPickerLabels { return monthPickerLabels(this.options.labels, this.options.i18n) }
  get locale() { return dateLocale(this.options.locale ?? this.options.i18n?.locale) }
  get value() { return this.rawValue }
  get focusedValue() { return this.focused }
  get year() { return this.viewYear }

  sync(options: MonthPickerOptions): void {
    this.options = options
    this.unavailable = new Set((options.unavailableMonths ?? []).map(item => this.normalize(item)).filter(Boolean))
    const controlledFocus = this.normalize(options.focusedValue)
    if (controlledFocus) {
      this.focused = this.clamp(controlledFocus)
      this.viewYear = parseYearMonth(this.focused)!.year
    } else if (this.rawValue !== this.lastValue) {
      if (this.rawValue) {
        this.focused = this.clamp(this.rawValue)
        this.viewYear = parseYearMonth(this.focused)!.year
      }
    } else {
      this.focused = this.clamp(this.focused)
      this.viewYear = parseYearMonth(this.focused)!.year
    }
    this.lastValue = this.rawValue
  }

  setValue(value: string): void {
    const normalized = this.normalize(value)
    this.internalValue = normalized
    this.lastValue = this.rawValue
    if (normalized) {
      this.focused = this.clamp(normalized)
      this.viewYear = parseYearMonth(this.focused)!.year
    }
  }

  focus(value: string): boolean {
    const normalized = this.normalize(value)
    if (!normalized) return false
    const next = this.clamp(normalized)
    if (next === this.focused) return false
    this.focused = next
    this.viewYear = parseYearMonth(next)!.year
    return true
  }

  setYear(year: number): boolean {
    if (this.options.disabled || !Number.isInteger(year) || year < 1 || year > 9999) return false
    const currentMonth = parseYearMonth(this.focused)?.month ?? 1
    const next = this.clamp(formatYearMonth(year, currentMonth))
    this.focused = next
    this.viewYear = parseYearMonth(next)!.year
    this.status = String(this.viewYear)
    return true
  }

  stepYear(delta: -1 | 1): boolean {
    if (delta < 0 ? this.previousDisabled : this.nextDisabled) return false
    return this.setYear(this.viewYear + delta)
  }

  select(value: string): string | undefined {
    const normalized = this.normalize(value)
    if (!normalized || this.locked || this.isOutOfRange(normalized) || this.isUnavailable(normalized)) return
    this.focused = normalized
    this.viewYear = parseYearMonth(normalized)!.year
    this.touched = true
    if (this.options.value === undefined) {
      this.internalValue = normalized
      this.lastValue = normalized
    }
    this.status = fill(this.labels.selected, { month: this.formatLong(normalized) })
    return normalized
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

  key(key: string, rtl = false): boolean {
    if (this.options.disabled) return false
    const current = parseYearMonth(this.focused)
    if (!current) return false
    let next: string | undefined
    if (key === 'ArrowLeft') next = addYearMonths(this.focused, rtl ? 1 : -1)
    else if (key === 'ArrowRight') next = addYearMonths(this.focused, rtl ? -1 : 1)
    else if (key === 'ArrowUp') next = addYearMonths(this.focused, -3)
    else if (key === 'ArrowDown') next = addYearMonths(this.focused, 3)
    else if (key === 'Home') next = formatYearMonth(current.year, 1)
    else if (key === 'End') next = formatYearMonth(current.year, 12)
    else if (key === 'PageUp') next = addYearMonths(this.focused, -12)
    else if (key === 'PageDown') next = addYearMonths(this.focused, 12)
    else return false
    if (!next) return false
    this.focused = this.clamp(next)
    this.viewYear = parseYearMonth(this.focused)!.year
    return true
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.internalValue = this.normalize(this.options.defaultValue)
    this.lastValue = this.rawValue
    const fallback = this.rawValue || this.normalize(this.options.defaultFocusedValue)
    if (fallback) {
      this.focused = this.clamp(fallback)
      this.viewYear = parseYearMonth(this.focused)!.year
    }
    this.touched = false
    this.status = ''
  }

  get previousDisabled(): boolean {
    const min = this.minYm
    return !!this.options.disabled || this.viewYear <= 1 || (!!min && compareYearMonth(formatYearMonth(this.viewYear - 1, 12), min)! < 0)
  }

  get nextDisabled(): boolean {
    const max = this.maxYm
    return !!this.options.disabled || this.viewYear >= 9999 || (!!max && compareYearMonth(formatYearMonth(this.viewYear + 1, 1), max)! > 0)
  }

  get view(): MonthPickerView {
    const { errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required, clearable } = this.options
    const labels = this.labels
    const fmt = this.formatters()
    const today = calendarDate(this.options.today, 'en-US', 'gregory') ?? (this.connected ? currentDate(this.locale, 'gregory') : undefined)
    const currentYm = today && formatYearMonth(today.year, today.month)
    const minYm = this.minYm
    const maxYm = this.maxYm
    const minYear = minYm ? parseYearMonth(minYm)!.year : 1
    const maxYear = maxYm ? parseYearMonth(maxYm)!.year : 9999
    const rows: MonthPickerCell[][] = []
    for (let row = 0; row < 4; row++) {
      const cells: MonthPickerCell[] = []
      for (let col = 0; col < 3; col++) {
        const month = row * 3 + col + 1
        const ym = formatYearMonth(this.viewYear, month)
        const utc = new CalendarDate(this.viewYear, month, 1).toDate('UTC')
        const disabled = !!this.options.disabled || this.isOutOfRange(ym)
        cells.push({
          value: ym,
          month,
          text: fmt.shortMonth.format(utc),
          label: fmt.longMonthYear.format(utc),
          selected: ym === this.rawValue,
          current: ym === currentYm,
          disabled,
          unavailable: this.isUnavailable(ym),
          focused: ym === this.focused,
        })
      }
      rows.push(cells)
    }

    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const problem = this.locked ? '' : this.problem(labels)
    const validation = problem || (required && !this.locked && !this.rawValue ? labels.required : '')
    const error = errorMessage || (this.touched || behavior === 'aria' ? validation : '')
    const fieldName = ariaLabel || label
    const part = (name: string) => fieldName ? `${fieldName}: ${name}` : name

    return {
      value: this.rawValue,
      year: this.viewYear,
      minYear,
      maxYear,
      previousDisabled: this.previousDisabled,
      nextDisabled: this.nextDisabled,
      gridLabel: String(this.viewYear),
      groupLabel: ariaLabelledby ? undefined : fieldName || labels.field,
      previousYearLabel: part(labels.previousYear),
      nextYearLabel: part(labels.nextYear),
      yearLabel: part(labels.year),
      clearLabel: part(labels.clear),
      canClear: !!clearable && !!this.rawValue && !this.locked,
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

  private get minYm(): string | undefined {
    const parsed = parseYearMonth(this.options.min)
    return parsed ? formatYearMonth(parsed.year, parsed.month) : undefined
  }

  private get maxYm(): string | undefined {
    const parsed = parseYearMonth(this.options.max)
    return parsed ? formatYearMonth(parsed.year, parsed.month) : undefined
  }

  private normalize(value?: string): string {
    const parsed = parseYearMonth(value)
    return parsed ? formatYearMonth(parsed.year, parsed.month) : ''
  }

  private clamp(ym: string): string {
    const min = this.minYm
    const max = this.maxYm
    if (min && compareYearMonth(ym, min)! < 0) return min
    if (max && compareYearMonth(ym, max)! > 0) return max
    return ym
  }

  private isOutOfRange(ym: string): boolean {
    const min = this.minYm
    const max = this.maxYm
    return (!!min && compareYearMonth(ym, min)! < 0) || (!!max && compareYearMonth(ym, max)! > 0)
  }

  private isUnavailable(ym: string): boolean {
    return this.unavailable.has(ym) || !!this.options.isMonthUnavailable?.(ym)
  }

  private problem(labels: MonthPickerLabels): string {
    const raw = this.options.value ?? this.internalValue
    if (!raw) return ''
    const parsed = parseYearMonth(raw)
    if (!parsed) return labels.invalid
    const ym = formatYearMonth(parsed.year, parsed.month)
    const min = this.minYm
    const max = this.maxYm
    if (min && compareYearMonth(ym, min)! < 0) return fill(labels.min, { min: this.formatLong(min) })
    if (max && compareYearMonth(ym, max)! > 0) return fill(labels.max, { max: this.formatLong(max) })
    if (this.isUnavailable(ym)) return labels.unavailable
    return ''
  }

  private formatters(): MonthFormatters {
    const locale = this.locale
    if (this.cachedFormatters?.locale !== locale) {
      const base = { calendar: 'gregory', timeZone: 'UTC' } as const
      this.cachedFormatters = {
        locale,
        shortMonth: new DateFormatter(locale, { month: 'short', ...base }),
        longMonthYear: new DateFormatter(locale, { month: 'long', year: 'numeric', ...base }),
      }
    }
    return this.cachedFormatters
  }

  private formatLong(ym: string): string {
    const parsed = parseYearMonth(ym)
    if (!parsed) return ym
    return this.formatters().longMonthYear.format(new CalendarDate(parsed.year, parsed.month, 1).toDate('UTC'))
  }
}

export function syncMonthPicker(root: HTMLElement, view: MonthPickerView): void {
  const year = root.querySelector<HTMLInputElement>('.month-picker-year')
  if (year && year.value !== String(view.year)) year.value = String(view.year)
  const hidden = root.querySelector<HTMLInputElement>('.month-picker-value')
  if (hidden && hidden.value !== view.value) hidden.value = view.value
  const proxy = root.querySelector<HTMLInputElement>('.month-picker-proxy')
  if (proxy) {
    if (proxy.value !== view.value) proxy.value = view.value
    proxy.setCustomValidity(view.customValidity)
  }
}

export function connectMonthPicker(root: HTMLElement, state: MonthPickerState, binding: MonthPickerBinding): () => void {
  const events = new AbortController()
  const { signal } = events
  const focusActive = () => {
    queueMicrotask(() => {
      if (!signal.aborted) root.querySelector<HTMLButtonElement>('[data-month][tabindex="0"]')?.focus()
    })
  }
  const update = (options?: { value?: string; focus?: boolean; notifyFocus?: boolean }) => {
    syncMonthPicker(root, state.view)
    if (options?.value !== undefined) binding.onValueChange(options.value)
    if (options?.notifyFocus) binding.onFocusChange?.(state.focusedValue)
    binding.render()
    if (options?.focus) focusActive()
  }

  root.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null
    if (!target) return
    const cell = target.closest<HTMLButtonElement>('button[data-month]')
    if (cell && root.contains(cell)) {
      const selected = state.select(cell.dataset.month!)
      if (selected !== undefined) update({ value: selected, focus: root.contains(document.activeElement) })
      return
    }
    const nav = target.closest<HTMLButtonElement>('[data-month-nav]')
    if (nav && root.contains(nav)) {
      if (state.stepYear(nav.dataset.monthNav === '-1' ? -1 : 1)) update({ notifyFocus: true })
      return
    }
    const clear = target.closest<HTMLButtonElement>('[data-month-clear]')
    if (clear && root.contains(clear)) {
      const cleared = state.clear()
      if (cleared !== undefined) update({ value: cleared, focus: true })
    }
  }, { signal })

  root.addEventListener('change', event => {
    const target = event.target
    if (target instanceof HTMLInputElement && target.classList.contains('month-picker-year')) {
      const parsed = Number(target.value)
      if (state.setYear(parsed)) update({ notifyFocus: true })
      else syncMonthPicker(root, state.view)
    }
  }, { signal })

  root.addEventListener('keydown', event => {
    if (!(event.target instanceof HTMLElement) || !event.target.hasAttribute('data-month')) return
    const rtl = (event.key === 'ArrowLeft' || event.key === 'ArrowRight') && isRtl(root)
    if (state.key(event.key, rtl)) {
      event.preventDefault()
      update({ focus: true, notifyFocus: true })
    }
  }, { signal })

  root.addEventListener('focusin', event => {
    const ym = (event.target as HTMLElement | null)?.dataset.month
    if (ym && ym !== state.focusedValue && state.focus(ym)) {
      for (const button of root.querySelectorAll<HTMLButtonElement>('[data-month]')) {
        button.tabIndex = button === event.target ? 0 : -1
      }
      binding.onFocusChange?.(state.focusedValue)
    }
  }, { signal })

  redirectProxyFocus(root, '.month-picker-proxy', signal, () => root.querySelector<HTMLElement>('[data-month][tabindex="0"]'))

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
