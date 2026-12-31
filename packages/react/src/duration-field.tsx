import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectDurationField, DurationFieldState, syncDurationField } from '@umstack/core'
import type { AccessibilityProps, DurationFieldOptions, InputVariant, LabelPlacement, Radius, SemanticColor, Size } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/number-input'
import '@umstack/core/css/duration-field'

export type { DurationFieldLabels } from '@umstack/core'

export interface DurationFieldProps
  extends AccessibilityProps, Omit<DurationFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  labelPlacement?: LabelPlacement
  hideStepper?: boolean
  fullWidth?: boolean
  name?: string
  minutesName?: string
  onValueChange?: (value: string, minutes: number | null) => void
  onMinutesChange?: (minutes: number | null) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

function StepIcon({ path }: { path: string }) {
  return (
    <svg className="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

export function DurationField({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'flat',
  color = 'default',
  size = 'md',
  radius,
  labelPlacement = 'outside',
  hideStepper = false,
  fullWidth = true,
  name,
  minutesName,
  onValueChange,
  onMinutesChange,
  className,
  ref,
  ...field
}: DurationFieldProps) {
  'use no memo'
  const id = `um-df-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: DurationFieldOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new DurationFieldState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbacksRef = useRef({ onValueChange, onMinutesChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbacksRef.current = { onValueChange, onMinutesChange }
    if (rootRef.current) syncDurationField(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectDurationField(rootRef.current, state, {
      onValueChange: (value, minutes) => callbacksRef.current.onValueChange?.(value, minutes),
      onMinutesChange: minutes => callbacksRef.current.onMinutesChange?.(minutes),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  const inside = labelPlacement === 'inside'
  const label = field.label && <label htmlFor={`${id}-hours`} className="number-input-label">{field.label}</label>

  return (
    <div
      ref={setRootRef}
      className={cls('number-input-wrapper', 'duration-field', className)}
      data-variant={variant}
      data-color={color}
      data-size={size}
      data-radius={radius}
      data-label-placement={labelPlacement}
      data-full-width={fullWidth ? 'true' : undefined}
      data-disabled={field.disabled ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {!inside && label}
      <div className="number-input-field-wrapper">
        {inside && label}
        <div className="number-input-inner-wrapper">
          <div className="duration-field-segments" role="group" aria-label={view.groupLabel} aria-labelledby={ariaLabelledby}>
            <input
              id={`${id}-hours`}
              type="text"
              inputMode="numeric"
              role="spinbutton"
              className="duration-field-part"
              data-duration-part="hours"
              autoComplete="off"
              placeholder="0"
              defaultValue={view.hoursText}
              disabled={field.disabled}
              readOnly={field.readOnly}
              aria-label={view.hoursLabel}
              aria-describedby={view.describedBy}
              aria-invalid={view.error ? 'true' : undefined}
              aria-required={(view.behavior === 'aria' && field.required) || undefined}
              aria-valuemin={0}
              aria-valuenow={view.minutes !== null ? view.hoursValue : undefined}
            />
            <span className="duration-field-unit" aria-hidden="true">{view.hoursUnit}</span>
            <input
              id={`${id}-minutes`}
              type="text"
              inputMode="numeric"
              role="spinbutton"
              className="duration-field-part"
              data-duration-part="minutes"
              autoComplete="off"
              placeholder="00"
              defaultValue={view.minutesPartText}
              disabled={field.disabled}
              readOnly={field.readOnly}
              aria-label={view.minutesLabel}
              aria-describedby={view.describedBy}
              aria-invalid={view.error ? 'true' : undefined}
              aria-required={(view.behavior === 'aria' && field.required) || undefined}
              aria-valuemin={0}
              aria-valuemax={59}
              aria-valuenow={view.minutes !== null ? view.minutesValue : undefined}
            />
            <span className="duration-field-unit" aria-hidden="true">{view.minutesUnit}</span>
          </div>
          {view.canClear && (
            <button type="button" className="duration-field-clear" data-duration-clear="" aria-label={view.clearLabel}>×</button>
          )}
          {!hideStepper && !field.readOnly && (
            <div className="number-input-stepper-wrapper">
              <button type="button" className="number-input-stepper" data-duration-step="1" aria-label={view.increaseLabel} disabled={field.disabled}>
                <StepIcon path="M6 14l6-6 6 6" />
              </button>
              <button type="button" className="number-input-stepper" data-duration-step="-1" aria-label={view.decreaseLabel} disabled={field.disabled}>
                <StepIcon path="M6 10l6 6 6-6" />
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="duration-field-helper">
        {field.description && <p id={`${id}-description`} className="duration-field-description">{field.description}</p>}
        <p id={`${id}-error`} className="duration-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      </div>
      <p className="duration-field-status" role="status">{view.status}</p>
      <input type="hidden" className="duration-field-value" name={name} value={view.value} disabled={field.disabled} />
      <input type="hidden" className="duration-field-minutes-value" name={minutesName} value={view.minutesText} disabled={field.disabled} />
      <input type="text" className="duration-field-proxy" tabIndex={-1} aria-hidden="true" defaultValue={view.value} disabled={field.disabled} required={view.behavior === 'native' && field.required && !field.readOnly} />
    </div>
  )
}
