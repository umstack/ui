import '@umstack/core/css/password-field'
import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectPasswordField, PasswordFieldState, syncPasswordField } from '@umstack/core'
import type { AccessibilityProps, InputVariant, PasswordFieldOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { PasswordFieldLabels, PasswordPurpose, PasswordRule } from '@umstack/core'

export interface PasswordFieldProps
  extends AccessibilityProps, Omit<PasswordFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  name?: string
  placeholder?: string
  onValueChange?: (value: string) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function PasswordField({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'flat',
  name,
  placeholder,
  onValueChange,
  className,
  ref,
  ...field
}: PasswordFieldProps) {
  'use no memo'
  const id = `um-pw-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: PasswordFieldOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new PasswordFieldState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const latestRef = useRef({ onValueChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    latestRef.current = { onValueChange }
    if (rootRef.current) syncPasswordField(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectPasswordField(rootRef.current, state, {
      onValueChange: value => latestRef.current.onValueChange?.(value),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('password-field', className)}
      data-variant={variant}
      data-disabled={field.disabled ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <label htmlFor={`${id}-input`} className="password-field-label">{field.label}</label>}
      <div className="password-field-box">
        <input
          type={view.inputType}
          id={`${id}-input`}
          name={name}
          className="password-field-input"
          autoComplete={view.autocomplete}
          autoCapitalize="none"
          spellCheck={false}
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
        <button
          type="button"
          className="password-field-toggle"
          aria-controls={`${id}-input`}
          aria-label={view.toggleLabel}
          disabled={field.disabled}
        >
          {view.toggleLabel}
        </button>
      </div>
      {view.rules.length > 0 && (
        <ul id={`${id}-rules`} className="password-field-rules" aria-label={view.rulesHeading}>
          {view.rules.map(rule => (
            <li key={rule.id} className="password-field-rule" data-met={rule.met ? 'true' : 'false'}>
              <span className="password-field-rule-mark" aria-hidden="true">{rule.met ? '✓' : '•'}</span>
              <span className="password-field-sr-only">{rule.stateText}: </span>
              <span>{rule.label}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="password-field-helper">
        {field.description && <p id={`${id}-description`} className="password-field-description">{field.description}</p>}
        <p id={`${id}-error`} className="password-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      </div>
      <p className="password-field-status" role="status">{view.status}</p>
    </div>
  )
}
