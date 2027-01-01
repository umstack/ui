import '@umstack/core/css/rating'
import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectRating, RatingState, syncRating } from '@umstack/core'
import type { AccessibilityProps, RatingOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { RatingLabels, RatingVariant } from '@umstack/core'

export interface RatingProps
  extends AccessibilityProps, Omit<RatingOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: number | null) => void
  className?: string
  ref?: Ref<HTMLFieldSetElement>
}

const STAR_PATH = 'M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z'

export function Rating({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  onValueChange,
  className,
  ref,
  ...field
}: RatingProps) {
  'use no memo'
  const id = `um-rt-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: RatingOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new RatingState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLFieldSetElement | null>(null)
  const latestRef = useRef({ onValueChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    latestRef.current = { onValueChange }
    if (rootRef.current) syncRating(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectRating(rootRef.current, state, {
      onValueChange: value => latestRef.current.onValueChange?.(value),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <fieldset
      ref={setRootRef}
      className={cls('rating', className)}
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      aria-describedby={view.describedBy}
      data-variant={view.variant}
      data-disabled={field.disabled ? 'true' : undefined}
      data-readonly={field.readOnly ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <legend id={`${id}-label`} className="rating-label">{field.label}</legend>}
      <div className="rating-row">
        <div className="rating-items">
          {view.items.map(item => (
            <label
              key={item.value}
              htmlFor={item.id}
              className="rating-item"
              data-checked={item.checked ? 'true' : undefined}
              data-filled={item.filled ? 'true' : undefined}
            >
              <input
                id={item.id}
                type="radio"
                name={view.inputName}
                value={item.value}
                className="rating-input"
                defaultChecked={item.checked}
                disabled={field.disabled}
                required={view.required}
                aria-label={item.label}
              />
              {view.variant === 'star' ? (
                <svg className="rating-star-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d={STAR_PATH} fill={item.filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.75" />
                </svg>
              ) : (
                <span className="rating-number" aria-hidden="true">{item.value}</span>
              )}
            </label>
          ))}
        </div>
        {view.canClear && (
          <button type="button" className="rating-clear" disabled={field.disabled}>{view.clearLabel}</button>
        )}
      </div>
      {field.description && <p id={`${id}-description`} className="rating-description">{field.description}</p>}
      <p id={`${id}-error`} className="rating-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="rating-status" role="status">{view.status}</p>
    </fieldset>
  )
}
