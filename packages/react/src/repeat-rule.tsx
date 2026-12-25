import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectRepeatRule, RepeatRuleState, syncRepeatRule } from '@umstack/core'
import type { AccessibilityProps, RepeatRuleOptions, SemanticColor } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/repeat-rule'

export type { RepeatRuleLabels } from '@umstack/core'

export interface RepeatRuleProps
  extends AccessibilityProps, Omit<RepeatRuleOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  color?: SemanticColor
  name?: string
  onValueChange?: (value: string) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function RepeatRule({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  color = 'primary',
  name,
  onValueChange,
  className,
  ref,
  ...field
}: RepeatRuleProps) {
  const id = `um-rr-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const options: RepeatRuleOptions = { ...field, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new RepeatRuleState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbacksRef = useRef({ onValueChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbacksRef.current = { onValueChange }
    if (rootRef.current) syncRepeatRule(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectRepeatRule(rootRef.current, state, {
      onValueChange: value => callbacksRef.current.onValueChange?.(value),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('repeat-rule', className)}
      role="group"
      aria-label={view.groupLabel}
      aria-labelledby={ariaLabelledby}
      aria-describedby={view.describedBy}
      aria-disabled={field.disabled || undefined}
      data-color={color}
      data-disabled={field.disabled ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <span className="repeat-rule-label">{field.label}</span>}
      <div className="repeat-rule-row">
        <select className="repeat-rule-select" data-rr-field="freq" aria-label={view.frequencyLabel} defaultValue={view.spec.freq} disabled={view.locked}>
          {view.frequencies.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
        <input type="number" className="repeat-rule-input" data-rr-field="interval" aria-label={view.intervalLabel} min={1} max={999} defaultValue={String(view.spec.interval)} disabled={field.disabled} readOnly={field.readOnly} />
      </div>

      {view.spec.freq === 'WEEKLY' && (
        <div className="repeat-rule-weekdays" role="group" aria-label={view.weekdaysLabel}>
          {view.weekdays.map(wd => (
            <button
              key={wd.code}
              type="button"
              className="repeat-rule-weekday"
              data-rr-weekday={wd.code}
              aria-label={wd.long}
              aria-pressed={wd.selected}
              disabled={view.locked}
            >
              {wd.short}
            </button>
          ))}
        </div>
      )}

      {view.spec.freq === 'MONTHLY' && (
        <div className="repeat-rule-row">
          <select className="repeat-rule-select" data-rr-field="monthlyMode" aria-label={view.monthlyModeLabel} defaultValue={view.spec.monthlyMode ?? 'monthday'} disabled={view.locked}>
            {view.monthlyModes.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
          {view.spec.monthlyMode !== 'weekday' ? (
            <select className="repeat-rule-select" data-rr-field="byMonthDay" aria-label={view.dayOfMonthLabel} defaultValue={String(view.spec.byMonthDay ?? 1)} disabled={view.locked}>
              {view.monthDays.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          ) : (
            <>
              <select className="repeat-rule-select" data-rr-field="monthlyOrdinal" aria-label={view.ordinalLabel} defaultValue={String(view.spec.monthlyOrdinal ?? 1)} disabled={view.locked}>
                {view.ordinals.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
              <select className="repeat-rule-select" data-rr-field="monthlyWeekday" aria-label={view.weekdayLabel} defaultValue={view.spec.monthlyWeekday ?? 'MO'} disabled={view.locked}>
                {view.weekdays.map(wd => <option key={wd.code} value={wd.code}>{wd.long}</option>)}
              </select>
            </>
          )}
        </div>
      )}

      {view.spec.freq === 'YEARLY' && (
        <div className="repeat-rule-row">
          <select className="repeat-rule-select" data-rr-field="byMonth" aria-label={view.monthLabel} defaultValue={String(view.spec.byMonth ?? 1)} disabled={view.locked}>
            {view.months.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
          <select className="repeat-rule-select" data-rr-field="byMonthDay" aria-label={view.dayOfMonthLabel} defaultValue={String(view.spec.byMonthDay ?? 1)} disabled={view.locked}>
            {view.monthDays.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </div>
      )}

      <div className="repeat-rule-row">
        <select className="repeat-rule-select" data-rr-field="endMode" aria-label={view.endsLabel} defaultValue={view.spec.endMode} disabled={view.locked}>
          {view.endModes.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
        {view.spec.endMode === 'until' && (
          <input type="date" className="repeat-rule-input" data-rr-field="until" aria-label={view.untilDateLabel} min={view.minUntil} max={view.maxUntil} defaultValue={view.spec.until ?? ''} disabled={field.disabled} readOnly={field.readOnly} />
        )}
        {view.spec.endMode === 'count' && (
          <input type="number" className="repeat-rule-input" data-rr-field="count" aria-label={view.occurrencesLabel} min={1} max={9999} defaultValue={String(view.spec.count ?? 5)} disabled={field.disabled} readOnly={field.readOnly} />
        )}
      </div>

      {view.sentence && <p className="repeat-rule-summary" aria-live="polite">{view.sentence}</p>}

      <div className="repeat-rule-preview-box">
        <p className="repeat-rule-preview-heading">{view.previewHeading}</p>
        {view.preview.length > 0 ? (
          <ol className="repeat-rule-preview">
            {view.preview.map(item => (
              <li key={item.value} className="repeat-rule-preview-item" data-unavailable={item.unavailable ? 'true' : undefined}>
                <time dateTime={item.value}>{item.text}</time>
                {item.unavailable && <span className="repeat-rule-preview-badge">{view.unavailableBadge}</span>}
              </li>
            ))}
          </ol>
        ) : (
          <p className="repeat-rule-preview-empty">{view.previewEmpty}</p>
        )}
      </div>

      <div className="repeat-rule-helper">
        {field.description && <p id={`${id}-description`} className="repeat-rule-description">{field.description}</p>}
        <p id={`${id}-error`} className="repeat-rule-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      </div>
      <p className="repeat-rule-status" role="status">{view.status}</p>
      <input type="hidden" className="repeat-rule-value" name={name} value={view.value} disabled={field.disabled} />
      <input type="text" className="repeat-rule-proxy" tabIndex={-1} aria-hidden="true" defaultValue={view.value} disabled={field.disabled} required={view.behavior === 'native' && field.required && !field.readOnly} />
    </div>
  )
}
