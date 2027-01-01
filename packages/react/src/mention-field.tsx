import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectMentionField, MentionFieldState, syncMentionField } from '@umstack/core'
import type {
  AccessibilityProps,
  InputVariant,
  MentionFieldOptions,
  MentionItem,
  MentionMatch,
  Radius,
  Size,
} from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/mention-field'

export type { MentionFieldLabels, MentionItem, MentionMatch } from '@umstack/core'

export interface MentionFieldProps
  extends AccessibilityProps, Omit<MentionFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  /** Optional hidden form field name submitting the structured mentions JSON array. */
  mentionsName?: string
  onValueChange?: (value: string, mentions: MentionMatch[]) => void
  onSelect?: (item: MentionItem) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function MentionField({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'flat',
  size = 'md',
  radius,
  fullWidth = true,
  name,
  mentionsName,
  onValueChange,
  onSelect,
  className,
  ref,
  ...field
}: MentionFieldProps) {
  'use no memo'
  const id = `um-mf-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: MentionFieldOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new MentionFieldState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbacks = useRef({ onValueChange, onSelect })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbacks.current = { onValueChange, onSelect }
    if (rootRef.current) syncMentionField(rootRef.current, state)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectMentionField(rootRef.current, state, {
      onValueChange: (value, mentions) => callbacks.current.onValueChange?.(value, mentions),
      onSelect: item => callbacks.current.onSelect?.(item),
      render: () => setVersion(version => version + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('mention-field', className)}
      data-variant={variant}
      data-size={size}
      data-radius={radius}
      data-full-width={fullWidth ? 'true' : undefined}
      data-disabled={field.disabled ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && (
        <label id={`${id}-label`} htmlFor={`${id}-input`} className="mention-field-label">{field.label}</label>
      )}
      <div className="mention-field-control">
        <textarea
          id={`${id}-input`}
          className="mention-field-input"
          name={name}
          rows={view.rows}
          defaultValue={view.value}
          placeholder={field.placeholder}
          disabled={field.disabled}
          readOnly={field.readOnly}
          required={view.behavior === 'native' && field.required}
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={view.expanded}
          aria-controls={`${id}-list`}
          aria-activedescendant={view.activeId}
          aria-label={view.inputLabel}
          aria-labelledby={view.inputLabelledby}
          aria-describedby={view.describedBy}
          aria-invalid={view.error ? 'true' : undefined}
          aria-required={(view.behavior === 'aria' && field.required) || undefined}
        />
      </div>
      <div id={`${id}-popup`} className="mention-field-popup" popover="manual" hidden={!view.open}>
        <div id={`${id}-list`} className="mention-field-list" role="listbox" aria-label={view.labels.suggestions} hidden={!view.expanded}>
          {view.entries.map(entry => (
            <div
              key={entry.value}
              id={entry.id}
              className="mention-field-option"
              role="option"
              aria-selected={entry.active}
              aria-disabled={entry.disabled || undefined}
              data-value={entry.value}
              data-active={entry.active ? 'true' : undefined}
            >
              <span className="mention-field-option-main">
                <span className="mention-field-option-label">{entry.label}</span>
                {entry.description && <span className="mention-field-option-description">{entry.description}</span>}
              </span>
              <span className="mention-field-option-handle" dir="ltr">{entry.handleText}</span>
            </div>
          ))}
        </div>
        <p className="mention-field-empty" hidden={!view.message}>{view.message}</p>
      </div>
      <input type="hidden" className="mention-field-mentions" name={mentionsName} defaultValue={view.mentionsJson} disabled={field.disabled} />
      {field.description && <p id={`${id}-description`} className="mention-field-description">{field.description}</p>}
      <p id={`${id}-error`} className="mention-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="mention-field-status" role="status">{view.status}</p>
    </div>
  )
}
