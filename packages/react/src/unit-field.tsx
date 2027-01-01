import '@umstack/core/css/unit-field'
import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectUnitField, syncUnitField, UnitFieldState } from '@umstack/core'
import type { AccessibilityProps, InputVariant, UnitFieldOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { UnitFieldLabels, UnitOption } from '@umstack/core'

export interface UnitFieldProps
  extends AccessibilityProps, Omit<UnitFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  name?: string
  unitName?: string
  placeholder?: string
  onValueChange?: (value: string) => void
  onUnitChange?: (unit: string) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function UnitField({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'flat',
  name,
  unitName,
  placeholder,
  onValueChange,
  onUnitChange,
  className,
  ref,
  ...field
}: UnitFieldProps) {
  'use no memo'
  const id = `um-uf-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: UnitFieldOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new UnitFieldState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const latestRef = useRef({ onValueChange, onUnitChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    latestRef.current = { onValueChange, onUnitChange }
    if (rootRef.current) syncUnitField(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectUnitField(rootRef.current, state, {
      onValueChange: value => latestRef.current.onValueChange?.(value),
      onUnitChange: unit => latestRef.current.onUnitChange?.(unit),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('unit-field', className)}
      data-variant={variant}
      data-disabled={field.disabled ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <label htmlFor={`${id}-input`} className="unit-field-label">{field.label}</label>}
      <div className="unit-field-box">
        <input
          type="text"
          inputMode="decimal"
          id={`${id}-input`}
          className="unit-field-input"
          autoComplete="off"
          defaultValue={view.text}
          placeholder={placeholder}
          disabled={field.disabled}
          readOnly={field.readOnly}
          required={view.behavior === 'native' && field.required}
          aria-required={(view.behavior === 'aria' && field.required) || undefined}
          aria-label={view.inputLabel}
          aria-labelledby={ariaLabelledby}
          aria-describedby={view.describedBy}
          aria-invalid={view.error ? 'true' : undefined}
        />
        {view.units.length > 0 ? (
          <select className="unit-field-select" aria-label={view.unitSelectLabel} defaultValue={view.unit} disabled={view.locked}>
            {view.units.map(opt => <option key={opt.value} value={opt.value}>{opt.symbol}</option>)}
          </select>
        ) : (
          view.symbol && <span className="unit-field-symbol" aria-hidden="true">{view.symbol}</span>
        )}
      </div>
      <div className="unit-field-helper">
        {field.description && <p id={`${id}-description`} className="unit-field-description">{field.description}</p>}
        <p id={`${id}-error`} className="unit-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      </div>
      {view.units.length === 0 && view.unitName && <span id={`${id}-unit`} className="unit-field-note">{view.unitName}</span>}
      <p className="unit-field-status" role="status">{view.status}</p>
      <input type="hidden" className="unit-field-value" name={name} value={view.value} disabled={field.disabled} />
      <input type="hidden" className="unit-field-unit-value" name={unitName} value={view.unit} disabled={field.disabled} />
    </div>
  )
}
