import '@umstack/core/css/choice-cards'
import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { ChoiceCardsState, cls, connectChoiceCards, syncChoiceCards } from '@umstack/core'
import type { AccessibilityProps, ChoiceCardsOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { ChoiceCardOption, ChoiceCardsLabels, ChoiceCardsMode } from '@umstack/core'

export interface ChoiceCardsProps
  extends AccessibilityProps, Omit<ChoiceCardsOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: string[]) => void
  className?: string
  ref?: Ref<HTMLFieldSetElement>
}

export function ChoiceCards({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  onValueChange,
  className,
  ref,
  ...field
}: ChoiceCardsProps) {
  'use no memo'
  const id = `um-cc-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: ChoiceCardsOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new ChoiceCardsState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLFieldSetElement | null>(null)
  const latestRef = useRef({ onValueChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    latestRef.current = { onValueChange }
    if (rootRef.current) syncChoiceCards(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectChoiceCards(rootRef.current, state, {
      onValueChange: value => latestRef.current.onValueChange?.(value),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <fieldset
      ref={setRootRef}
      className={cls('choice-cards', className)}
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      aria-describedby={view.describedBy}
      data-disabled={field.disabled ? 'true' : undefined}
      data-readonly={field.readOnly ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <legend id={`${id}-label`} className="choice-cards-label">{field.label}</legend>}
      {field.description && <p id={`${id}-description`} className="choice-cards-description">{field.description}</p>}
      <div className="choice-cards-grid">
        {view.items.map(item => (
          <label
            key={item.value}
            htmlFor={item.id}
            className="choice-card"
            data-checked={item.checked ? 'true' : undefined}
            data-disabled={item.disabled ? 'true' : undefined}
          >
            {item.imageSrc && <img className="choice-card-media" src={item.imageSrc} alt={item.imageAlt} />}
            <div className="choice-card-body">
              <div className="choice-card-top">
                <div className="choice-card-heading">
                  <span className="choice-card-title">{item.title}</span>
                  {item.badge && <span className="choice-card-badge">{item.badge}</span>}
                </div>
                <input
                  id={item.id}
                  type={item.inputType}
                  name={item.inputName}
                  value={item.value}
                  className="choice-card-input"
                  defaultChecked={item.checked}
                  disabled={item.disabled}
                  required={view.required && !item.disabled}
                />
              </div>
              {item.description && <span className="choice-card-description">{item.description}</span>}
            </div>
          </label>
        ))}
      </div>
      <p id={`${id}-error`} className="choice-cards-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="choice-cards-status" role="status">{view.status}</p>
    </fieldset>
  )
}
