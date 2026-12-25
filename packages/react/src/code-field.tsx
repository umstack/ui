import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, CodeFieldState, connectCodeField, syncCodeField } from '@umstack/core'
import type { AccessibilityProps, CodeFieldDiagnostic, CodeFieldLabels, CodeFieldOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/code-field'

export type { CodeFieldDiagnostic, CodeFieldLabels }

export interface CodeFieldProps
  extends AccessibilityProps, Omit<CodeFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function CodeField({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  name,
  onValueChange,
  className,
  ref,
  ...field
}: CodeFieldProps) {
  const id = `um-cf-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const options: CodeFieldOptions = { ...field, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new CodeFieldState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbacksRef = useRef({ onValueChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbacksRef.current = { onValueChange }
    if (rootRef.current) syncCodeField(rootRef.current, view, state)
  })

  useEffect(() => {
    if (!rootRef.current) return
    return connectCodeField(rootRef.current, state, {
      onValueChange: value => callbacksRef.current.onValueChange?.(value),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('code-field', className)}
      data-disabled={view.disabled ? 'true' : undefined}
      data-required={view.required ? 'true' : undefined}
      data-invalid={view.invalid ? 'true' : undefined}
    >
      {field.label && <label id={`${id}-label`} htmlFor={`${id}-textarea`} className="code-field-label">{field.label}</label>}
      <div className="code-field-frame">
        <div className="code-field-body">
          <div className="code-field-gutter" aria-hidden="true">
            {view.lines.map(line => (
              <span
                key={line.number}
                className="code-field-line"
                data-active={String(line.active)}
                data-severity={line.severity}
              >
                {line.severity && <span className="code-field-marker" />}
                {line.number}
              </span>
            ))}
          </div>
          <textarea
            id={`${id}-textarea`}
            className="code-field-textarea"
            name={name}
            rows={view.rows}
            defaultValue={view.value}
            placeholder={view.placeholder}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            dir="ltr"
            disabled={view.disabled}
            readOnly={view.readOnly}
            required={view.behavior === 'native' && view.required}
            aria-label={view.textareaLabel}
            aria-labelledby={view.textareaLabelledby}
            aria-describedby={view.describedBy}
            aria-required={(view.behavior === 'aria' && view.required) || undefined}
            aria-invalid={view.invalid ? 'true' : undefined}
          />
        </div>
        <div className="code-field-bar">
          <div className="code-field-meta">
            {view.language && <span className="code-field-language">{view.language}</span>}
            <span className="code-field-summary">{view.diagnosticSummary}</span>
          </div>
          <span className="code-field-cursor">{view.cursorText}</span>
        </div>
        <ul id={`${id}-diagnostics`} className="code-field-diagnostics" aria-label={view.labels.diagnostics} hidden={view.diagnostics.length === 0}>
          {view.diagnostics.map(diag => (
            <li key={`${diag.index}-${diag.line}-${diag.column}`}>
              <button
                type="button"
                className="code-field-diagnostic-button"
                data-severity={diag.severity}
                data-code-diagnostic-line={String(diag.line)}
                data-code-diagnostic-column={String(diag.column)}
                aria-label={diag.buttonLabel}
              >
                <span className="code-field-diagnostic-badge">{diag.severityText}</span>
                <span className="code-field-diagnostic-pos">{diag.line}:{diag.column}</span>
                <span className="code-field-diagnostic-message">{diag.message}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="code-field-helper">
        {field.description && <p id={`${id}-description`} className="code-field-description">{field.description}</p>}
        <p id={`${id}-error`} className="code-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      </div>
      <p className="code-field-status" role="status">{view.status}</p>
    </div>
  )
}
