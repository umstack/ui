import '@umstack/core/css/tag-input'
import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectTagInput, syncTagInput, TagInputState, xIcon } from '@umstack/core'
import type {
  AccessibilityProps,
  InputVariant,
  Radius,
  SemanticColor,
  Size,
  TagInputOptions,
  TagInputRejection,
} from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { TagInputLabels, TagInputRejection, TagInputType } from '@umstack/core'

export interface TagInputProps
  extends AccessibilityProps, Omit<TagInputOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  name?: string
  placeholder?: string
  onValueChange?: (value: string[]) => void
  onReject?: (rejected: TagInputRejection[]) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function TagInput({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'flat',
  color = 'default',
  size = 'md',
  radius,
  name,
  placeholder,
  onValueChange,
  onReject,
  className,
  ref,
  ...field
}: TagInputProps) {
  'use no memo'
  const id = `um-ti-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: TagInputOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new TagInputState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const latestRef = useRef({ name, disabled: !!field.disabled, onValueChange, onReject })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    latestRef.current = { name, disabled: !!field.disabled, onValueChange, onReject }
    if (rootRef.current) syncTagInput(rootRef.current, view, name, !!field.disabled)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectTagInput(rootRef.current, state, {
      name: () => latestRef.current.name,
      disabled: () => latestRef.current.disabled,
      onValueChange: value => latestRef.current.onValueChange?.(value),
      onReject: rejected => latestRef.current.onReject?.(rejected),
      render: () => setVersion(v => v + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('tag-input', className)}
      data-variant={variant}
      data-color={color}
      data-size={size}
      data-radius={radius}
      data-disabled={field.disabled ? 'true' : undefined}
      data-readonly={field.readOnly ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && <label htmlFor={`${id}-input`} className="tag-input-label">{field.label}</label>}
      <div className="tag-input-box">
        <ul className="tag-input-list" aria-label={view.listLabel}>
          {view.tags.map(tag => (
            <li key={`${tag.index}-${tag.value}`} className="tag-input-tag">
              <span className="tag-input-tag-text">{tag.value}</span>
              {!field.readOnly && (
                <button
                  type="button"
                  className="tag-input-remove"
                  data-tag-index={tag.index}
                  aria-label={tag.removeLabel}
                  disabled={field.disabled}
                >
                  <svg className="tag-input-remove-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={xIcon} />
                  </svg>
                </button>
              )}
            </li>
          ))}
        </ul>
        <input
          type="text"
          id={`${id}-input`}
          className="tag-input-input"
          autoComplete="off"
          defaultValue={view.draft}
          placeholder={placeholder}
          disabled={field.disabled}
          readOnly={field.readOnly}
          required={view.behavior === 'native' && field.required && view.values.length === 0}
          aria-required={(view.behavior === 'aria' && field.required) || undefined}
          aria-label={view.inputLabel}
          aria-labelledby={ariaLabelledby}
          aria-describedby={view.describedBy}
          aria-invalid={view.error ? 'true' : undefined}
        />
      </div>
      <div className="tag-input-helper">
        {field.description && <p id={`${id}-description`} className="tag-input-description">{field.description}</p>}
        <p id={`${id}-error`} className="tag-input-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      </div>
      <p className="tag-input-status" role="status">{view.status}</p>
      <span className="tag-input-values" hidden />
    </div>
  )
}
