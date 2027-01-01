import '@umstack/core/css/address-field'
import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { AddressFieldState, cls, connectAddressField, syncAddressField } from '@umstack/core'
import type { AccessibilityProps, AddressFieldOptions, AddressValue } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { AddressFieldLabels, AddressValue } from '@umstack/core'

export interface AddressFieldProps
  extends AccessibilityProps, Omit<AddressFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: AddressValue) => void
  className?: string
  ref?: Ref<HTMLFieldSetElement>
}

export function AddressField({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  onValueChange,
  className,
  ref,
  ...field
}: AddressFieldProps) {
  'use no memo'
  const id = `um-af-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: AddressFieldOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new AddressFieldState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLFieldSetElement | null>(null)
  const latestRef = useRef({ onValueChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    latestRef.current = { onValueChange }
    if (rootRef.current) syncAddressField(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectAddressField(rootRef.current, state, {
      onValueChange: value => latestRef.current.onValueChange?.(value),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <fieldset
      ref={setRootRef}
      className={cls('address-field', className)}
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      aria-describedby={view.describedBy}
      data-disabled={field.disabled ? 'true' : undefined}
      data-readonly={field.readOnly ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <legend id={`${id}-label`} className="address-field-label">{field.label}</legend>}
      {field.description && <p id={`${id}-description`} className="address-field-description">{field.description}</p>}
      <div className="address-field-grid">
        {view.parts.map(part => (
          <div key={part.key} className="address-field-part">
            <label htmlFor={part.id} className="address-field-part-label">{part.label}</label>
            <input
              id={part.id}
              type="text"
              inputMode={part.inputMode}
              name={part.name}
              className="address-field-input"
              data-address-part={part.key}
              autoComplete={part.autocomplete}
              defaultValue={part.value}
              disabled={field.disabled}
              readOnly={field.readOnly}
              required={view.behavior === 'native' && part.required}
              aria-required={(view.behavior === 'aria' && part.required) || undefined}
              aria-invalid={part.invalid ? 'true' : undefined}
              aria-describedby={part.describedBy}
            />
          </div>
        ))}
      </div>
      <p id={`${id}-error`} className="address-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
    </fieldset>
  )
}
