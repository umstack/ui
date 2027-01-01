import '@umstack/core/css/ukrainian-name-field'
import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectUkrainianNameField, syncUkrainianNameField, UkrainianNameFieldState } from '@umstack/core'
import type { AccessibilityProps, UkrainianNameFieldOptions, UkrainianNameValue } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { UkrainianNameFieldLabels, UkrainianNameValue } from '@umstack/core'

export interface UkrainianNameFieldProps
  extends AccessibilityProps, Omit<UkrainianNameFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: UkrainianNameValue) => void
  className?: string
  ref?: Ref<HTMLFieldSetElement>
}

export function UkrainianNameField({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  onValueChange,
  className,
  ref,
  ...field
}: UkrainianNameFieldProps) {
  'use no memo'
  const id = `um-un-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: UkrainianNameFieldOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new UkrainianNameFieldState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLFieldSetElement | null>(null)
  const latestRef = useRef({ onValueChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    latestRef.current = { onValueChange }
    if (rootRef.current) syncUkrainianNameField(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectUkrainianNameField(rootRef.current, state, {
      onValueChange: value => latestRef.current.onValueChange?.(value),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <fieldset
      ref={setRootRef}
      className={cls('uk-name-field', className)}
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      aria-describedby={view.describedBy}
      data-disabled={field.disabled ? 'true' : undefined}
      data-readonly={field.readOnly ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <legend id={`${id}-label`} className="uk-name-label">{field.label}</legend>}
      {field.description && <p id={`${id}-description`} className="uk-name-description">{field.description}</p>}
      <div className="uk-name-parts">
        {view.parts.map(part => (
          <div key={part.key} className="uk-name-part">
            <label htmlFor={part.id} className="uk-name-part-label">
              <span>{part.label}</span>
              {part.hint && <span className="uk-name-part-hint">{part.hint}</span>}
            </label>
            <input
              id={part.id}
              type="text"
              name={part.name}
              className="uk-name-input"
              data-name-part={part.key}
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
      <p id={`${id}-error`} className="uk-name-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <div className="uk-name-notice">
        <p className="uk-name-status" role="status">{view.status}</p>
        {view.canUndo && <button type="button" className="uk-name-undo">{view.undoLabel}</button>}
      </div>
    </fieldset>
  )
}
