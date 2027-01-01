import '@umstack/core/css/survey-grid'
import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectSurveyGrid, SurveyGridState, syncSurveyGrid } from '@umstack/core'
import type { AccessibilityProps, SurveyGridOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { SurveyGridLabels, SurveyQuestion, SurveyScaleOption } from '@umstack/core'

export interface SurveyGridProps
  extends AccessibilityProps, Omit<SurveyGridOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: Record<string, string>) => void
  className?: string
  ref?: Ref<HTMLFieldSetElement>
}

export function SurveyGrid({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  onValueChange,
  className,
  ref,
  ...field
}: SurveyGridProps) {
  'use no memo'
  const id = `um-sg-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: SurveyGridOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new SurveyGridState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLFieldSetElement | null>(null)
  const latestRef = useRef({ onValueChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    latestRef.current = { onValueChange }
    if (rootRef.current) syncSurveyGrid(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectSurveyGrid(rootRef.current, state, {
      onValueChange: value => latestRef.current.onValueChange?.(value),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <fieldset
      ref={setRootRef}
      className={cls('survey-grid', className)}
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      aria-describedby={view.describedBy}
      data-disabled={field.disabled ? 'true' : undefined}
      data-readonly={field.readOnly ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <legend id={`${id}-label`} className="survey-grid-label">{field.label}</legend>}
      {field.description && <p id={`${id}-description`} className="survey-grid-description">{field.description}</p>}
      <table className="survey-grid-table">
        <thead className="survey-grid-head">
          <tr>
            <th scope="col">{view.questionColumnLabel}</th>
            {view.scale.map(opt => <th key={opt.value} scope="col">{opt.label}</th>)}
          </tr>
        </thead>
        <tbody className="survey-grid-body">
          {view.rows.map(row => (
            <tr key={row.id} className="survey-grid-row" data-question-row={row.id}>
              <th scope="row" className="survey-grid-question">
                {row.label}
                {row.description && <span className="survey-grid-question-desc">{row.description}</span>}
              </th>
              {row.cells.map(cell => (
                <td key={cell.value} className="survey-grid-cell">
                  <label htmlFor={cell.id} className="survey-grid-choice">
                    <input
                      id={cell.id}
                      type="radio"
                      name={cell.inputName}
                      value={cell.value}
                      className="survey-grid-radio"
                      data-question-id={cell.questionId}
                      defaultChecked={cell.checked}
                      disabled={cell.disabled}
                      required={view.behavior === 'native' && cell.required}
                      aria-label={cell.ariaLabel}
                    />
                    <span className="survey-grid-mobile-label">{cell.scaleLabel}</span>
                  </label>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p id={`${id}-error`} className="survey-grid-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="survey-grid-status" role="status">{view.status}</p>
    </fieldset>
  )
}
