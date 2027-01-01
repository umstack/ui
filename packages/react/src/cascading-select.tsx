import '@umstack/core/css/cascading-select'
import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { CascadingSelectState, cls, connectCascadingSelect, syncCascadingSelect } from '@umstack/core'
import type { AccessibilityProps, CascadingSelectOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { CascadingSelectLabels, CascadingSelectLevel, CascadingSelectOption } from '@umstack/core'

export interface CascadingSelectProps
  extends AccessibilityProps, Omit<CascadingSelectOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: string[]) => void
  className?: string
  ref?: Ref<HTMLFieldSetElement>
}

export function CascadingSelect({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  onValueChange,
  className,
  ref,
  ...field
}: CascadingSelectProps) {
  'use no memo'
  const id = `um-cs-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: CascadingSelectOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new CascadingSelectState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLFieldSetElement | null>(null)
  const latestRef = useRef({ onValueChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    latestRef.current = { onValueChange }
    if (rootRef.current) syncCascadingSelect(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectCascadingSelect(rootRef.current, state, {
      onValueChange: value => latestRef.current.onValueChange?.(value),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <fieldset
      ref={setRootRef}
      className={cls('cascading-select', className)}
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      aria-describedby={view.describedBy}
      data-disabled={field.disabled ? 'true' : undefined}
      data-readonly={field.readOnly ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <legend id={`${id}-label`} className="cascading-select-label">{field.label}</legend>}
      {field.description && <p id={`${id}-description`} className="cascading-select-description">{field.description}</p>}
      <div className="cascading-select-levels">
        {view.levels.map(level => (
          <div key={level.id} className="cascading-select-level" data-status={level.status}>
            <label htmlFor={level.selectId} className="cascading-select-level-label">{level.label}</label>
            <select
              id={level.selectId}
              name={level.hiddenValue === undefined ? level.name : undefined}
              className="cascading-select-control"
              data-level-index={level.index}
              defaultValue={level.value}
              disabled={level.selectDisabled}
              required={view.behavior === 'native' && level.required}
              aria-required={(view.behavior === 'aria' && level.required) || undefined}
              aria-busy={level.busy ? 'true' : undefined}
              aria-invalid={level.error ? 'true' : undefined}
            >
              <option value="">{level.placeholder}</option>
              {level.options.map(opt => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>{opt.label}</option>
              ))}
            </select>
            {level.error && (
              <div className="cascading-select-level-error">
                <span className="cascading-select-level-error-text">{level.error}</span>
                <button
                  type="button"
                  className="cascading-select-retry"
                  data-cascade-retry={level.index}
                  disabled={field.disabled || field.readOnly}
                >
                  {level.retryLabel}
                </button>
              </div>
            )}
            {level.emptyText && <span className="cascading-select-empty">{level.emptyText}</span>}
            {level.hiddenValue !== undefined && <input type="hidden" name={level.name} value={level.hiddenValue} />}
          </div>
        ))}
      </div>
      <p id={`${id}-error`} className="cascading-select-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="cascading-select-status" role="status">{view.status}</p>
    </fieldset>
  )
}
