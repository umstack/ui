import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectMonthPicker, MonthPickerState, syncMonthPicker } from '@umstack/core'
import type { AccessibilityProps, MonthPickerOptions, SemanticColor } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/month-picker'

export type { MonthPickerLabels } from '@umstack/core'

export interface MonthPickerProps
  extends AccessibilityProps, Omit<MonthPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  color?: SemanticColor
  name?: string
  onValueChange?: (value: string) => void
  onFocusChange?: (value: string) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function MonthPicker({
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
}: MonthPickerProps) {
  'use no memo'
  const id = `um-mp-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: MonthPickerOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new MonthPickerState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbacksRef = useRef({ onValueChange, onFocusChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbacksRef.current = { onValueChange, onFocusChange }
    if (rootRef.current) syncMonthPicker(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectMonthPicker(rootRef.current, state, {
      onValueChange: value => callbacksRef.current.onValueChange?.(value),
      onFocusChange: value => callbacksRef.current.onFocusChange?.(value),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('month-picker', className)}
      role="group"
      aria-label={view.groupLabel}
      aria-labelledby={ariaLabelledby}
      aria-describedby={view.describedBy}
      aria-disabled={field.disabled || undefined}
      data-color={color}
      data-disabled={field.disabled ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <span className="month-picker-label">{field.label}</span>}
      <div className="month-picker-header">
        <button type="button" className="month-picker-nav" data-month-nav="-1" aria-label={view.previousYearLabel} disabled={view.previousDisabled}>‹</button>
        <input
          type="number"
          className="month-picker-year"
          aria-label={view.yearLabel}
          min={view.minYear}
          max={view.maxYear}
          defaultValue={String(view.year)}
          disabled={field.disabled}
        />
        <button type="button" className="month-picker-nav" data-month-nav="1" aria-label={view.nextYearLabel} disabled={view.nextDisabled}>›</button>
      </div>
      <table className="month-picker-grid" role="grid" aria-label={view.gridLabel} aria-readonly={field.readOnly || undefined}>
        <tbody>
          {view.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map(cell => (
                <td key={cell.value} aria-selected={cell.selected}>
                  <button
                    type="button"
                    className="month-picker-cell"
                    data-month={cell.value}
                    tabIndex={cell.focused && !cell.disabled ? 0 : -1}
                    disabled={cell.disabled}
                    aria-disabled={cell.disabled || cell.unavailable || undefined}
                    aria-label={cell.label}
                    aria-current={cell.current ? 'date' : undefined}
                    data-selected={cell.selected ? 'true' : undefined}
                    data-current={cell.current ? 'true' : undefined}
                    data-unavailable={cell.unavailable ? 'true' : undefined}
                  >
                    {cell.text}
                  </button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {view.canClear && (
        <div className="month-picker-footer">
          <button type="button" className="month-picker-clear" data-month-clear="">{view.clearLabel}</button>
        </div>
      )}
      <div className="month-picker-helper">
        {field.description && <p id={`${id}-description`} className="month-picker-description">{field.description}</p>}
        <p id={`${id}-error`} className="month-picker-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      </div>
      <p className="month-picker-status" role="status">{view.status}</p>
      <input type="hidden" className="month-picker-value" name={name} value={view.value} disabled={field.disabled} />
      <input type="text" className="month-picker-proxy" tabIndex={-1} aria-hidden="true" defaultValue={view.value} disabled={field.disabled} required={view.behavior === 'native' && field.required && !field.readOnly} />
    </div>
  )
}
