import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type Ref,
} from 'react'
import { CalendarState, cls, mergeAriaIds, isRtl } from '@umstack/core'
import type { CalendarOptions, SemanticColor } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/calendar'

export interface CalendarProps extends CalendarOptions {
  label?: string
  'aria-label'?: string
  'aria-describedby'?: string
  color?: SemanticColor
  description?: string
  errorMessage?: string
  showMonthAndYearPickers?: boolean
  onValueChange?: (value: string) => void
  onValuesChange?: (values: string[]) => void
  onFocusChange?: (value: string) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function Calendar(props: CalendarProps) {
  'use no memo'
  const {
    label,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedby,
    color = 'primary',
    description,
    errorMessage,
    showMonthAndYearPickers,
    onValueChange,
    onValuesChange,
    onFocusChange,
    className,
    ref,
    ...calendarOptions
  } = props

  const i18n = useI18n()
  const resolvedI18n = calendarOptions.i18n ?? i18n
  const resolvedOptions: CalendarOptions = {
    ...calendarOptions,
    i18n: resolvedI18n,
    locale: calendarOptions.locale ?? resolvedI18n.locale,
  }
  const helperId = `um-cal-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}-helper`
  const helper = errorMessage || description
  const [state] = useState(() => new CalendarState(resolvedOptions))
  const [, setTick] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const pendingFocusRef = useRef(false)

  state.sync(resolvedOptions)
  const rerender = () => setTick(t => t + 1)

  useEffect(() => {
    if (!pendingFocusRef.current) return
    pendingFocusRef.current = false
    rootRef.current?.querySelector<HTMLButtonElement>('[data-date][tabindex="0"]')?.focus()
  })

  const notifyFocus = () => onFocusChange?.(state.focusedValue)

  const select = (dayValue: string) => {
    if (state.selectionMode === 'multiple') {
      const next = state.toggle(dayValue)
      if (next !== undefined) {
        if (rootRef.current?.contains(document.activeElement)) {
          pendingFocusRef.current = true
        }
        onValuesChange?.(next)
      }
      rerender()
      return
    }
    const selected = state.select(dayValue)
    if (selected !== undefined) {
      if (rootRef.current?.contains(document.activeElement)) {
        pendingFocusRef.current = true
      }
      onValueChange?.(selected)
      rerender()
    }
  }

  const page = (direction: -1 | 1) => {
    state.page(direction)
    notifyFocus()
    rerender()
  }

  const pick = (month: number, year: number) => {
    if (!Number.isInteger(month) || !Number.isInteger(year) || year < 1 || year > state.yearsInEra) {
      return
    }
    state.setMonthYear(month, year)
    notifyFocus()
    rerender()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!(event.target instanceof HTMLElement) || !event.target.hasAttribute('data-date')) return
    const rtl = isRtl(event.currentTarget)
    if (state.key(event.key, event.shiftKey, rtl)) {
      event.preventDefault()
      notifyFocus()
      pendingFocusRef.current = true
      rerender()
    }
  }

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (!(event.target instanceof HTMLElement)) return
    const dayValue = event.target.dataset.date
    if (dayValue && dayValue !== state.focusedValue) {
      state.focus(dayValue)
      notifyFocus()
      rerender()
    }
  }

  const months = state.months

  const setRootRef = useMergedRef(rootRef, ref)

  return (
    <div
      ref={setRootRef}
      className={cls('calendar', className)}
      role="group"
      aria-label={ariaLabel ?? label ?? resolvedI18n.t('calendar.label', 'Calendar')}
      aria-describedby={mergeAriaIds(ariaDescribedby, helper ? helperId : undefined)}
      aria-disabled={calendarOptions.disabled || undefined}
      data-color={color}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
    >
      <div className="calendar-header">
        <button
          type="button"
          className="calendar-nav-button"
          aria-label={resolvedI18n.t('calendar.previousMonth', 'Previous month')}
          disabled={state.previousDisabled}
          onClick={() => page(-1)}
        >
          ‹
        </button>
        <div className="calendar-title" aria-live="polite" aria-atomic="true">
          {months.map(month => month.title).join(' – ')}
        </div>
        <button
          type="button"
          className="calendar-nav-button"
          aria-label={resolvedI18n.t('calendar.nextMonth', 'Next month')}
          disabled={state.nextDisabled}
          onClick={() => page(1)}
        >
          ›
        </button>
      </div>
      {showMonthAndYearPickers && (
        <div className="calendar-pickers">
          <select
            aria-label={resolvedI18n.t('calendar.month', 'Month')}
            disabled={calendarOptions.disabled}
            value={String(state.month)}
            onChange={event => pick(Number(event.currentTarget.value), state.year)}
          >
            {Array.from({ length: state.monthsInYear }, (_, index) => (
              <option key={index + 1} value={String(index + 1)}>
                {state.monthLabel(index + 1)}
              </option>
            ))}
          </select>
          <input
            type="number"
            aria-label={resolvedI18n.t('calendar.year', 'Year')}
            min={1}
            max={state.yearsInEra}
            value={String(state.year)}
            disabled={calendarOptions.disabled}
            onChange={event => pick(state.month, Number(event.currentTarget.value))}
          />
        </div>
      )}
      <div className="calendar-months">
        {months.map(month => (
          <table
            key={month.value}
            className="calendar-grid"
            role="grid"
            aria-label={month.title}
            aria-multiselectable={state.selectionMode === 'multiple' ? 'true' : undefined}
            aria-readonly={calendarOptions.readOnly || undefined}
          >
            <thead>
              <tr>
                {month.weekdays.map((weekday, index) => (
                  <th key={index} scope="col" abbr={weekday.long}>
                    {weekday.short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {month.weeks.map((week, weekIndex) => (
                <tr key={weekIndex}>
                  {week.map(day => (
                    <td key={day.value} aria-selected={day.selected}>
                      <button
                        type="button"
                        className="calendar-day"
                        data-date={day.value}
                        tabIndex={day.focused && !day.disabled ? 0 : -1}
                        disabled={day.disabled}
                        aria-disabled={day.disabled || day.unavailable || undefined}
                        aria-label={day.label}
                        aria-current={day.today ? 'date' : undefined}
                        data-selected={day.selected ? 'true' : undefined}
                        data-today={day.today ? 'true' : undefined}
                        data-outside={day.outside ? 'true' : undefined}
                        data-unavailable={day.unavailable ? 'true' : undefined}
                        onClick={() => select(day.value)}
                      >
                        {day.text}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
      {state.selectionMode === 'multiple' && <p className="calendar-status" role="status">{state.status}</p>}
      {helper && (
        <p id={helperId} className="calendar-helper" data-invalid={errorMessage ? '' : undefined}>
          {helper}
        </p>
      )}
    </div>
  )
}
