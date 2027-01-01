import '@umstack/core/css/slug-field'
import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectSlugField, SlugFieldState, syncSlugField } from '@umstack/core'
import type { AccessibilityProps, InputVariant, SlugFieldOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { SlugFieldLabels } from '@umstack/core'

export interface SlugFieldProps
  extends AccessibilityProps, Omit<SlugFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  name?: string
  placeholder?: string
  onValueChange?: (value: string) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function SlugField({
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
}: SlugFieldProps) {
  'use no memo'
  const id = `um-sl-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: SlugFieldOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new SlugFieldState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const latestRef = useRef({ onValueChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    latestRef.current = { onValueChange }
    if (rootRef.current) syncSlugField(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectSlugField(rootRef.current, state, {
      onValueChange: value => latestRef.current.onValueChange?.(value),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('slug-field', className)}
      data-variant={variant}
      data-disabled={field.disabled ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <label htmlFor={`${id}-input`} className="slug-field-label">{field.label}</label>}
      <div className="slug-field-box">
        {view.prefix && <span id={`${id}-prefix`} className="slug-field-prefix">{view.prefix}</span>}
        <input
          type="text"
          id={`${id}-input`}
          name={name}
          className="slug-field-input"
          autoComplete="off"
          spellCheck={false}
          defaultValue={view.value}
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
        {view.canFollowAgain && (
          <button type="button" className="slug-field-follow" disabled={field.disabled}>{view.followLabel}</button>
        )}
      </div>
      <div className="slug-field-helper">
        {field.description && <p id={`${id}-description`} className="slug-field-description">{field.description}</p>}
        <p id={`${id}-error`} className="slug-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      </div>
      <p className="slug-field-status" role="status">{view.status}</p>
    </div>
  )
}
