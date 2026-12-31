import { useEffect, useId, useRef, useState, type CSSProperties, type Ref } from 'react'
import { cls, ColorPickerState, connectColorPicker, syncColorPicker } from '@umstack/core'
import type { AccessibilityProps, ColorPickerOptions, InputVariant, Radius, Size } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/color-picker'

export type { ColorPickerLabels, ColorSwatch } from '@umstack/core'

export interface ColorPickerProps
  extends AccessibilityProps, Omit<ColorPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  placeholder?: string
  /** Receives `#rrggbb`, `#rrggbbaa` when `alpha` is on, or an empty string. */
  onValueChange?: (value: string) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

const paint = (name: string, color: string | undefined) => ({ [name]: color }) as CSSProperties

export function ColorPicker({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'flat',
  size = 'md',
  radius,
  fullWidth = true,
  name,
  placeholder,
  onValueChange,
  className,
  ref,
  ...field
}: ColorPickerProps) {
  'use no memo'
  const contextI18n = useI18n()
  const id = `um-cp-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const options: ColorPickerOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new ColorPickerState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbackRef = useRef(onValueChange)
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbackRef.current = onValueChange
    if (rootRef.current) syncColorPicker(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectColorPicker(rootRef.current, state, {
      onValueChange: value => callbackRef.current?.(value),
      render: () => setVersion(version => version + 1),
    })
  }, [state])

  // Inputs stay uncontrolled: `syncColorPicker` owns their live values, so typed text survives a render.
  return (
    <div
      ref={setRootRef}
      className={cls('color-picker', className)}
      role="group"
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      data-variant={variant}
      data-size={size}
      data-radius={radius}
      data-full-width={fullWidth ? 'true' : undefined}
      data-disabled={field.disabled ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && (
        <label id={`${id}-label`} htmlFor={`${id}-input`} className="color-picker-label">{field.label}</label>
      )}
      <div className="color-picker-field">
        <span
          className="color-picker-well"
          data-empty={view.paint ? undefined : 'true'}
          style={paint('--color-picker-value', view.paint)}
        >
          <input
            type="color"
            className="color-picker-native"
            aria-label={view.nativeLabel}
            defaultValue={view.nativeValue}
            disabled={view.locked}
          />
        </span>
        <input
          type="text"
          id={`${id}-input`}
          className="color-picker-input"
          dir="ltr"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={view.text}
          placeholder={placeholder}
          disabled={field.disabled}
          readOnly={field.readOnly}
          required={view.behavior === 'native' && field.required}
          aria-required={(view.behavior === 'aria' && field.required) || undefined}
          aria-label={view.inputLabel}
          aria-labelledby={ariaLabelledby}
          aria-describedby={view.describedBy}
          aria-invalid={view.error ? 'true' : undefined}
        />
      </div>
      {field.alpha && (
        <label className="color-picker-opacity" style={paint('--color-picker-opaque', view.paint && view.nativeValue)}>
          <span>{view.labels.opacity}</span>
          <input
            type="range"
            className="color-picker-range"
            min={0}
            max={100}
            defaultValue={view.opacity}
            disabled={view.opacityLocked}
            aria-valuetext={view.opacityText}
          />
          <span className="color-picker-opacity-value" aria-hidden="true">{view.opacityText}</span>
        </label>
      )}
      {view.swatches.length > 0 && (
        <div className="color-picker-swatches" role="group" aria-label={view.labels.swatches}>
          {view.swatches.map(swatch => (
            <button
              key={swatch.value}
              type="button"
              className="color-picker-swatch"
              data-color-value={swatch.value}
              style={paint('--color-picker-value', swatch.value)}
              aria-label={swatch.label}
              aria-pressed={swatch.selected}
              disabled={view.locked}
            />
          ))}
        </div>
      )}
      <input type="hidden" className="color-picker-value" name={name} value={view.value} disabled={field.disabled} />
      {field.description && <p id={`${id}-description`} className="color-picker-description">{field.description}</p>}
      <p id={`${id}-error`} className="color-picker-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="color-picker-status" role="status">{view.status}</p>
    </div>
  )
}
