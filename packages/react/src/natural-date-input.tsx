import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectNaturalDateInput, NaturalDateInputState, syncNaturalDateInput, xIcon } from '@umstack/core'
import type {
  AccessibilityProps,
  InputVariant,
  NaturalDateInputOptions,
  Radius,
  SemanticColor,
  Size,
} from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/natural-date-input'

export type { NaturalDateInputLabels } from '@umstack/core'

export interface NaturalDateInputProps
  extends AccessibilityProps, Omit<NaturalDateInputOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  /** Form field name that receives the accepted ISO date (`YYYY-MM-DD`). */
  name?: string
  placeholder?: string
  /** Called with the accepted ISO date (`YYYY-MM-DD`), or `''` when cleared. */
  onValueChange?: (value: string) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function NaturalDateInput({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'flat',
  color = 'default',
  size = 'md',
  radius,
  fullWidth = true,
  name,
  placeholder,
  onValueChange,
  className,
  ref,
  ...field
}: NaturalDateInputProps) {
  'use no memo'
  const id = `um-ndi-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const resolvedI18n = field.i18n ?? contextI18n
  const options: NaturalDateInputOptions = {
    ...field,
    locale: field.locale ?? resolvedI18n.locale,
    i18n: resolvedI18n,
    ariaLabel,
    ariaLabelledby,
    ariaDescribedby,
  }
  const [state] = useState(() => new NaturalDateInputState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const onValueChangeRef = useRef(onValueChange)
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    onValueChangeRef.current = onValueChange
    if (rootRef.current) syncNaturalDateInput(rootRef.current, view)
  })

  useEffect(() => {
    if (!rootRef.current) return
    return connectNaturalDateInput(rootRef.current, state, {
      onValueChange: value => onValueChangeRef.current?.(value),
      render: () => setVersion(version => version + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('natural-date-input', className)}
      data-variant={variant}
      data-color={color}
      data-size={size}
      data-radius={radius}
      data-full-width={fullWidth ? 'true' : undefined}
      data-disabled={field.disabled ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && (
        <label htmlFor={`${id}-input`} className="natural-date-input-label">
          {field.label}
        </label>
      )}
      <div className="natural-date-input-frame">
        <input
          key="input"
          type="text"
          id={`${id}-input`}
          className="natural-date-input-field"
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
        {view.showClear && (
          <button
            type="button"
            className="natural-date-input-clear"
            data-natural-date-clear="true"
            aria-label={view.clearLabel}
            disabled={view.locked}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d={xIcon} />
            </svg>
          </button>
        )}
      </div>
      {view.pending && (
        <div
          id={`${id}-preview`}
          className="natural-date-input-preview"
          data-invalid={view.pending.canAccept ? undefined : 'true'}
        >
          <div className="natural-date-input-preview-body">
            <span className="natural-date-input-preview-text">{view.pending.label}</span>
            <span className="natural-date-input-preview-meta">
              <code className="natural-date-input-preview-iso">{view.pending.iso}</code>
              <span className="natural-date-input-preview-hint">{view.pending.problem || view.hint}</span>
            </span>
          </div>
          <button
            type="button"
            className="natural-date-input-accept"
            data-natural-date-accept="true"
            disabled={!view.pending.canAccept}
          >
            {view.acceptLabel}
          </button>
        </div>
      )}
      <div className="natural-date-input-helper">
        {field.description && (
          <p id={`${id}-description`} className="natural-date-input-description">{field.description}</p>
        )}
        <p id={`${id}-error`} className="natural-date-input-error" aria-live="polite" hidden={!view.error}>
          {view.error}
        </p>
      </div>
      <p className="natural-date-input-status" role="status">{view.status}</p>
      <input type="hidden" className="natural-date-input-value" name={name} value={view.value} disabled={field.disabled} />
    </div>
  )
}
