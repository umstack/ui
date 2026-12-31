import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectWeekPicker, syncWeekPicker, WeekPickerState } from '@umstack/core'
import type { AccessibilityProps, SemanticColor, WeekPickerOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/week-picker'

export type { WeekPickerLabels } from '@umstack/core'

export interface WeekPickerProps
  extends AccessibilityProps, Omit<WeekPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  color?: SemanticColor
  name?: string
  onValueChange?: (value: string) => void
  onFocusChange?: (date: string) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function WeekPicker({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  color = 'primary',
  name,
  onValueChange,
  onFocusChange,
  className,
  ref,
  ...field
}: WeekPickerProps) {
  'use no memo'
  const id = `um-wp-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: WeekPickerOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new WeekPickerState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbacksRef = useRef({ onValueChange, onFocusChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbacksRef.current = { onValueChange, onFocusChange }
    if (rootRef.current) syncWeekPicker(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectWeekPicker(rootRef.current, state, {
      onValueChange: value => callbacksRef.current.onValueChange?.(value),
      onFocusChange: value => callbacksRef.current.onFocusChange?.(value),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('week-picker', className)}
      role="group"
      aria-label={view.groupLabel}
      aria-labelledby={ariaLabelledby}
      aria-describedby={view.describedBy}
      aria-disabled={field.disabled || undefined}
      data-color={color}
      data-disabled={field.disabled ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <span className="week-picker-label">{field.label}</span>}
      <div className="week-picker-header">
        <button type="button" className="week-picker-nav" data-week-nav="-1" aria-label={view.previousMonthLabel} disabled={view.previousDisabled}>‹</button>
        <div className="week-picker-title" aria-live="polite" aria-atomic="true">{view.title}</div>
        <button type="button" className="week-picker-nav" data-week-nav="1" aria-label={view.nextMonthLabel} disabled={view.nextDisabled}>›</button>
      </div>
      <table className="week-picker-grid" role="grid" aria-label={view.title} aria-readonly={field.readOnly || undefined}>
        <thead>
          <tr>
            <th scope="col" className="week-picker-week-col">{view.weekHeader}</th>
            {view.weekdays.map((wd, index) => <th key={index} scope="col" abbr={wd.long}>{wd.short}</th>)}
          </tr>
        </thead>
        <tbody>
          {view.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              <th scope="row" className="week-picker-week-col">
                <button
                  type="button"
                  className="week-picker-week-btn"
                  data-week-row={row.week}
                  tabIndex={-1}
                  aria-label={row.weekLabel}
                  disabled={row.disabled}
                  aria-disabled={row.disabled || row.unavailable || undefined}
                  data-selected={row.selected ? 'true' : undefined}
                  data-unavailable={row.unavailable ? 'true' : undefined}
                >
                  {row.weekText}
                </button>
              </th>
              {row.days.map(day => (
                <td key={day.date} aria-selected={day.selected}>
                  <button
                    type="button"
                    className="week-picker-day"
                    data-week-date={day.date}
                    data-week={day.week}
                    tabIndex={day.focused && !day.disabled ? 0 : -1}
                    disabled={day.disabled}
                    aria-disabled={day.disabled || day.unavailable || undefined}
                    aria-label={day.label}
                    aria-current={day.today ? 'date' : undefined}
                    data-selected={day.selected ? 'true' : undefined}
                    data-today={day.today ? 'true' : undefined}
                    data-outside={day.outside ? 'true' : undefined}
                    data-unavailable={day.unavailable ? 'true' : undefined}
                  >
                    {day.text}
                  </button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {(view.summary || view.canClear) && (
        <div className="week-picker-footer">
          <span className="week-picker-summary">{view.summary}</span>
          {view.canClear && <button type="button" className="week-picker-clear" data-week-clear="">{view.clearLabel}</button>}
        </div>
      )}
      <div className="week-picker-helper">
        {field.description && <p id={`${id}-description`} className="week-picker-description">{field.description}</p>}
        <p id={`${id}-error`} className="week-picker-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      </div>
      <p className="week-picker-status" role="status">{view.status}</p>
      <input type="hidden" className="week-picker-value" name={name} value={view.value} disabled={field.disabled} />
      <input type="text" className="week-picker-proxy" tabIndex={-1} aria-hidden="true" defaultValue={view.value} disabled={field.disabled} required={view.behavior === 'native' && field.required && !field.readOnly} />
    </div>
  )
}
