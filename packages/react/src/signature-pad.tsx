import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectSignaturePad, SignaturePadState, syncSignaturePad } from '@umstack/core'
import type { AccessibilityProps, Radius, SignaturePadOptions, SignaturePadVariant } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/signature-pad'

export { parseSignature, signatureToPng } from '@umstack/core'
export type { Signature, SignaturePadLabels, SignaturePadVariant, SignaturePngOptions } from '@umstack/core'

export interface SignaturePadProps
  extends AccessibilityProps, Omit<SignaturePadOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: SignaturePadVariant
  radius?: Radius
  name?: string
  /** Receives the signature as an SVG document, or an empty string. */
  onValueChange?: (value: string) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function SignaturePad({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'flat',
  radius,
  name,
  onValueChange,
  className,
  ref,
  ...field
}: SignaturePadProps) {
  'use no memo'
  const contextI18n = useI18n()
  const id = `um-sp-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const options: SignaturePadOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new SignaturePadState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbackRef = useRef(onValueChange)
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbackRef.current = onValueChange
    if (rootRef.current) syncSignaturePad(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectSignaturePad(rootRef.current, state, {
      onValueChange: value => callbackRef.current?.(value),
      render: () => setVersion(version => version + 1),
    })
  }, [state])

  // The input stays uncontrolled: `syncSignaturePad` owns its live value, so typed text survives a render.
  return (
    <div
      ref={setRootRef}
      className={cls('signature-pad', className)}
      role="group"
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      data-variant={variant}
      data-radius={radius}
      data-disabled={field.disabled ? 'true' : undefined}
      data-readonly={field.readOnly ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && (
        <label id={`${id}-label`} htmlFor={`${id}-input`} className="signature-pad-label">{field.label}</label>
      )}
      <div className="signature-pad-surface" data-blank={view.blank ? '' : undefined}>
        <svg className="signature-pad-image" viewBox="0 0 480 160" role="img" aria-label={view.imageLabel}>
          <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path className="signature-pad-ink" d={view.path} />
            <path className="signature-pad-live" />
          </g>
          <text
            className="signature-pad-name"
            x="240"
            y={view.nameY}
            textAnchor="middle"
            fontFamily="Segoe Script, Snell Roundhand, cursive"
            fontSize={view.nameSize}
            fill="currentColor"
          >
            {view.name}
          </text>
        </svg>
        <span className="signature-pad-hint" aria-hidden="true">{view.labels.hint}</span>
      </div>
      <div className="signature-pad-actions">
        <button
          type="button"
          className="signature-pad-button"
          data-action="undo"
          disabled={view.locked}
          aria-disabled={view.canUndo ? undefined : 'true'}
        >
          {view.labels.undo}
        </button>
        <button
          type="button"
          className="signature-pad-button"
          data-action="clear"
          disabled={view.locked}
          aria-disabled={view.canClear ? undefined : 'true'}
        >
          {view.labels.clear}
        </button>
      </div>
      <label htmlFor={`${id}-input`} className="signature-pad-type">{view.labels.type}</label>
      <input
        type="text"
        id={`${id}-input`}
        className="signature-pad-input"
        dir="auto"
        autoComplete="name"
        spellCheck={false}
        maxLength={100}
        defaultValue={view.text}
        disabled={field.disabled}
        readOnly={field.readOnly}
        required={view.behavior === 'native' && view.inputRequired}
        aria-required={(view.behavior === 'aria' && view.inputRequired) || undefined}
        aria-describedby={view.describedBy}
        aria-invalid={view.error ? 'true' : undefined}
      />
      <input type="hidden" className="signature-pad-value" name={name} value={view.value} disabled={field.disabled} />
      {field.description && <p id={`${id}-description`} className="signature-pad-description">{field.description}</p>}
      <p id={`${id}-error`} className="signature-pad-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="signature-pad-status" role="status">{view.status}</p>
    </div>
  )
}
