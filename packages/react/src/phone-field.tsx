import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectPhoneField, PhoneFieldState, syncPhoneField } from '@umstack/core'
import type { AccessibilityProps, InputVariant, PhoneFieldOptions, Radius, Size } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/phone-field'

export type { PhoneFieldLabels } from '@umstack/core'

export interface PhoneFieldProps
  extends AccessibilityProps, Omit<PhoneFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  placeholder?: string
  /** Defaults to `tel`, a full international number. */
  autoComplete?: string
  /** Receives the international number typed so far, such as `+380671234567`, or an empty string. */
  onValueChange?: (value: string) => void
  /** Receives the ISO region code after the user picks a country or types a number from another one. */
  onCountryChange?: (country: string | undefined) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function PhoneField({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'flat',
  size = 'md',
  radius,
  fullWidth = true,
  name,
  placeholder,
  autoComplete = 'tel',
  onValueChange,
  onCountryChange,
  className,
  ref,
  ...field
}: PhoneFieldProps) {
  'use no memo'
  const contextI18n = useI18n()
  const resolvedI18n = field.i18n ?? contextI18n
  const id = `um-pf-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const options: PhoneFieldOptions = {
    ...field,
    i18n: resolvedI18n,
    locale: field.locale ?? resolvedI18n.locale,
    ariaLabel,
    ariaLabelledby,
    ariaDescribedby,
  }
  const [state] = useState(() => new PhoneFieldState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbacks = useRef({ onValueChange, onCountryChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbacks.current = { onValueChange, onCountryChange }
    if (rootRef.current) syncPhoneField(rootRef.current, state)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectPhoneField(rootRef.current, state, {
      onValueChange: value => callbacks.current.onValueChange?.(value),
      onCountryChange: country => callbacks.current.onCountryChange?.(country),
      render: () => setVersion(version => version + 1),
    })
  }, [state])

  // Inputs stay uncontrolled: `syncPhoneField` owns their live values, so the cursor survives a render.
  return (
    <div
      ref={setRootRef}
      className={cls('phone-field', className)}
      role="group"
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      data-variant={variant}
      data-size={size}
      data-radius={radius}
      data-full-width={fullWidth ? 'true' : undefined}
      data-disabled={field.disabled ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && (
        <label id={`${id}-label`} htmlFor={`${id}-input`} className="phone-field-label">{field.label}</label>
      )}
      <div className="phone-field-control">
        <button
          type="button"
          className="phone-field-country"
          aria-label={view.countryLabel}
          aria-haspopup="dialog"
          aria-expanded={view.open}
          aria-controls={`${id}-popup`}
          disabled={view.locked}
        >
          <span dir="ltr">{view.countryText}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        <div id={`${id}-popup`} className="phone-field-popup" popover="manual" role="dialog" dir={resolvedI18n.hasProvider ? resolvedI18n.direction : undefined} aria-label={view.labels.country}>
          <input
            type="text"
            className="phone-field-search"
            role="combobox"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="go"
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-expanded={view.entries.length > 0}
            aria-controls={`${id}-list`}
            aria-activedescendant={view.activeId}
            aria-label={view.labels.search}
            placeholder={view.labels.search}
          />
          <div id={`${id}-list`} className="phone-field-list" role="listbox" aria-label={view.labels.country} hidden={!view.entries.length}>
            {view.entries.map(entry => (
              <div
                key={entry.code}
                id={entry.id}
                className="phone-field-option"
                role="option"
                aria-selected={entry.selected}
                data-country={entry.code}
                data-active={entry.active ? 'true' : undefined}
              >
                <span className="phone-field-option-name">{entry.name}</span>
                <span className="phone-field-option-code" dir="ltr">{entry.callingCode}</span>
              </div>
            ))}
          </div>
          <p className="phone-field-empty" aria-hidden="true" hidden={view.entries.length > 0}>{view.labels.empty}</p>
        </div>
        <input
          type="tel"
          id={`${id}-input`}
          className="phone-field-input"
          dir="ltr"
          autoComplete={autoComplete}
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
      </div>
      <input type="hidden" className="phone-field-value" name={name} value={view.value} disabled={field.disabled} />
      {field.description && <p id={`${id}-description`} className="phone-field-description">{field.description}</p>}
      <p id={`${id}-error`} className="phone-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="phone-field-status" role="status">{view.status}</p>
    </div>
  )
}
