import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectWorkingHours, syncWorkingHours, WorkingHoursState } from '@umstack/core'
import type { AccessibilityProps, WorkingHoursOptions, WorkingHoursSchedule } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/working-hours'

export type { WorkingHoursLabels, WorkingHoursSchedule } from '@umstack/core'

export interface WorkingHoursProps
  extends AccessibilityProps, Omit<WorkingHoursOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: WorkingHoursSchedule) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function WorkingHours({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  name,
  onValueChange,
  className,
  ref,
  ...field
}: WorkingHoursProps) {
  const id = `um-wh-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const options: WorkingHoursOptions = { ...field, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new WorkingHoursState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbacksRef = useRef({ onValueChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbacksRef.current = { onValueChange }
    if (rootRef.current) syncWorkingHours(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectWorkingHours(rootRef.current, state, {
      onValueChange: value => callbacksRef.current.onValueChange?.(value),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  const closedText = field.labels?.closed ?? 'Closed'
  const addBreakText = field.labels?.addBreak ?? 'Add break'
  const copyText = field.labels?.copy ?? 'Copy to other days'

  return (
    <div
      ref={setRootRef}
      className={cls('working-hours', className)}
      role="group"
      aria-label={view.groupLabel}
      aria-labelledby={ariaLabelledby}
      aria-describedby={view.describedBy}
      aria-disabled={field.disabled || undefined}
      data-disabled={field.disabled ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <span className="working-hours-label">{field.label}</span>}
      <div className="working-hours-days">
        {view.days.map(day => (
          <div key={day.day} className="working-hours-day" data-day={day.day} data-invalid={day.error ? 'true' : undefined}>
            <div className="working-hours-day-head">
              <span className="working-hours-day-name">{day.label}</span>
              <label className="working-hours-closed-toggle">
                <input type="checkbox" data-wh-closed={day.day} defaultChecked={day.closed} disabled={view.locked} aria-label={day.closedLabel} />
                <span>{closedText}</span>
              </label>
              <div className="working-hours-actions">
                {day.canAddBreak && (
                  <button type="button" className="working-hours-btn" data-wh-add-break={day.day} aria-label={day.addBreakLabel}>{addBreakText}</button>
                )}
                {!view.locked && (
                  <button type="button" className="working-hours-btn" data-wh-copy-open={day.day} aria-label={day.copyLabel} aria-expanded={day.copyOpen}>{copyText}</button>
                )}
              </div>
            </div>
            {!day.closed && (
              <div className="working-hours-shifts">
                {day.shifts.map(shift => (
                  <div key={shift.index}>
                    <div className="working-hours-shift-row">
                      <input
                        type="time"
                        className="working-hours-time"
                        data-wh-time="start"
                        data-wh-day={day.day}
                        data-wh-shift={shift.index}
                        defaultValue={shift.start}
                        disabled={field.disabled}
                        readOnly={field.readOnly}
                        aria-label={shift.startLabel}
                        aria-invalid={shift.error ? 'true' : undefined}
                      />
                      <span className="working-hours-dash" aria-hidden="true">–</span>
                      <input
                        type="time"
                        className="working-hours-time"
                        data-wh-time="end"
                        data-wh-day={day.day}
                        data-wh-shift={shift.index}
                        defaultValue={shift.end}
                        disabled={field.disabled}
                        readOnly={field.readOnly}
                        aria-label={shift.endLabel}
                        aria-invalid={shift.error ? 'true' : undefined}
                      />
                      {shift.overnight && <span className="working-hours-badge" data-overnight="true">{shift.overnightBadge}</span>}
                      {shift.canRemove && (
                        <button type="button" className="working-hours-btn" data-wh-day={day.day} data-wh-remove-shift={shift.index} aria-label={shift.removeLabel}>×</button>
                      )}
                    </div>
                    {shift.breakAfter && <div className="working-hours-break">{shift.breakAfter}</div>}
                  </div>
                ))}
              </div>
            )}
            {day.copyOpen && (
              <div className="working-hours-copy-panel">
                <p className="working-hours-copy-title">{day.copyHeading}</p>
                <div className="working-hours-copy-presets">
                  <button type="button" className="working-hours-btn" data-wh-copy-preset="weekdays">{view.copyWeekdaysLabel}</button>
                  <button type="button" className="working-hours-btn" data-wh-copy-preset="weekend">{view.copyWeekendLabel}</button>
                  <button type="button" className="working-hours-btn" data-wh-copy-preset="all">{view.copyAllLabel}</button>
                </div>
                <div className="working-hours-copy-targets">
                  {day.copyTargets.map(target => (
                    <label key={target.day} className="working-hours-copy-option">
                      <input type="checkbox" data-wh-copy-target={target.day} defaultChecked={target.checked} />
                      <span>{target.shortLabel}</span>
                    </label>
                  ))}
                </div>
                <div className="working-hours-copy-footer">
                  <button type="button" className="working-hours-btn" data-wh-copy-preset="apply">{view.copyApplyLabel}</button>
                  <button type="button" className="working-hours-btn" data-wh-copy-preset="cancel">{view.copyCancelLabel}</button>
                </div>
              </div>
            )}
            {day.error && <p className="working-hours-day-error">{day.error}</p>}
          </div>
        ))}
      </div>
      <div className="working-hours-helper">
        {field.description && <p id={`${id}-description`} className="working-hours-description">{field.description}</p>}
        <p id={`${id}-error`} className="working-hours-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      </div>
      <p className="working-hours-status" role="status">{view.status}</p>
      <input type="hidden" className="working-hours-value" name={name} value={view.serialized} disabled={field.disabled} />
      <input type="text" className="working-hours-proxy" tabIndex={-1} aria-hidden="true" defaultValue={view.serialized} disabled={field.disabled} />
    </div>
  )
}
