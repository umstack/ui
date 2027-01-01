import { useEffect, useId, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { cls, EmojiPickerController, EmojiPickerState } from '@umstack/core'
import type {
  AccessibilityProps,
  EmojiPickerOptions,
  EmojiSkinTone,
  InputVariant,
  Radius,
  Size,
} from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/emoji-picker'

export type { EmojiCategoryId, EmojiItem, EmojiPickerLabels, EmojiSkinTone } from '@umstack/core'

export interface EmojiPickerProps
  extends AccessibilityProps, Omit<EmojiPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  onValueChange?: (value: string) => void
  onRecentChange?: (recent: string[]) => void
  onSkinToneChange?: (tone: EmojiSkinTone) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function EmojiPicker({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'flat',
  size = 'md',
  radius,
  fullWidth = true,
  name,
  onValueChange,
  onRecentChange,
  onSkinToneChange,
  className,
  ref,
  ...field
}: EmojiPickerProps) {
  'use no memo'
  const id = `um-ep-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: EmojiPickerOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new EmojiPickerState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const controllerRef = useRef<EmojiPickerController | null>(null)
  const callbacks = useRef({ onValueChange, onRecentChange, onSkinToneChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useIsomorphicLayoutEffect(() => {
    callbacks.current = { onValueChange, onRecentChange, onSkinToneChange }
    controllerRef.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const controller = new EmojiPickerController(rootRef.current!, state, {
      onValueChange: value => callbacks.current.onValueChange?.(value),
      onRecentChange: recent => callbacks.current.onRecentChange?.(recent),
      onSkinToneChange: tone => callbacks.current.onSkinToneChange?.(tone),
      render: () => setVersion(version => version + 1),
    })
    controllerRef.current = controller
    controller.connect()
    return () => {
      controller.disconnect()
      controllerRef.current = null
    }
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('emoji-picker', className)}
      data-variant={variant}
      data-size={size}
      data-radius={radius}
      data-full-width={fullWidth ? 'true' : undefined}
      data-disabled={field.disabled ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && (
        <label id={`${id}-label`} htmlFor={view.inline ? undefined : `${id}-trigger`} className="emoji-picker-label">{field.label}</label>
      )}
      {!view.inline && (
        <div className="emoji-picker-control">
          <button
            type="button"
            id={`${id}-trigger`}
            className="emoji-picker-trigger"
            role="combobox"
            disabled={field.disabled}
            data-empty={view.empty ? 'true' : undefined}
            aria-haspopup="dialog"
            aria-expanded={view.open}
            aria-controls={`${id}-panel`}
            aria-label={view.triggerLabel}
            aria-labelledby={view.triggerLabelledby}
            aria-describedby={view.describedBy}
            aria-required={field.required || undefined}
            aria-readonly={field.readOnly || undefined}
            aria-invalid={view.error ? 'true' : undefined}
          >
            {view.displayText}
          </button>
          {view.showClear && (
            <button type="button" className="emoji-picker-clear" aria-label={view.labels.clear}>×</button>
          )}
        </div>
      )}
      <div
        id={`${id}-panel`}
        className="emoji-picker-panel"
        popover={view.inline ? undefined : 'manual'}
        role={view.inline ? 'group' : 'dialog'}
        aria-label={view.triggerLabel ?? view.labels.field}
        aria-labelledby={view.triggerLabelledby}
        aria-describedby={view.inline ? view.describedBy : undefined}
        hidden={!view.inline && !view.open}
      />
      <input
        type="text"
        className="emoji-picker-value"
        name={name}
        defaultValue={view.value}
        disabled={field.disabled}
        required={view.behavior === 'native' && field.required}
        tabIndex={-1}
        aria-hidden="true"
        autoComplete="off"
      />
      {field.description && <p id={`${id}-description`} className="emoji-picker-description">{field.description}</p>}
      <p id={`${id}-error`} className="emoji-picker-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="emoji-picker-status" role="status">{view.status}</p>
    </div>
  )
}
