import '@umstack/core/css/consent-field'
import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectConsentField, ConsentFieldState, syncConsentField } from '@umstack/core'
import type { AccessibilityProps, ConsentFieldOptions, ConsentRecord } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export type { ConsentFieldLabels, ConsentRecord } from '@umstack/core'

export interface ConsentFieldProps
  extends AccessibilityProps, Omit<ConsentFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onConsentChange?: (record: ConsentRecord) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function ConsentField({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  onConsentChange,
  className,
  ref,
  ...field
}: ConsentFieldProps) {
  const id = `um-cf-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const options: ConsentFieldOptions = { ...field, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new ConsentFieldState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const latestRef = useRef({ onConsentChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    latestRef.current = { onConsentChange }
    if (rootRef.current) syncConsentField(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectConsentField(rootRef.current, state, {
      onConsentChange: record => latestRef.current.onConsentChange?.(record),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  const submitMeta = view.agreed && !field.disabled

  return (
    <div
      ref={setRootRef}
      className={cls('consent-field', className)}
      data-disabled={field.disabled ? 'true' : undefined}
      data-readonly={field.readOnly ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- wraps checkbox and visible text spans */}
      <label htmlFor={`${id}-input`} className="consent-field-row">
        <input
          id={`${id}-input`}
          type="checkbox"
          name={view.checkboxName}
          value={view.checkboxValue}
          className="consent-field-input"
          defaultChecked={false}
          disabled={field.disabled}
          required={view.behavior === 'native' && view.required}
          aria-required={(view.behavior === 'aria' && view.required) || undefined}
          aria-label={view.inputLabel}
          aria-labelledby={view.labelledBy}
          aria-describedby={view.describedBy}
          aria-invalid={view.error ? 'true' : undefined}
        />
        <span className="consent-field-body">
          <span id={`${id}-text`} className="consent-field-text">{view.text}</span>
          <span id={`${id}-meta`} className="consent-field-meta">{view.versionLabel} · SHA-256: {view.hash.slice(0, 12)}…</span>
        </span>
      </label>
      {field.description && <p id={`${id}-description`} className="consent-field-description">{field.description}</p>}
      <p id={`${id}-error`} className="consent-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="consent-field-status" role="status">{view.status}</p>
      <input type="hidden" className="consent-field-version" name={view.versionName} value={view.version} disabled={!submitMeta} />
      <input type="hidden" className="consent-field-hash" name={view.hashName} value={view.hash} disabled={!submitMeta} />
    </div>
  )
}
