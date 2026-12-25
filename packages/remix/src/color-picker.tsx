import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, ColorPickerState, connectColorPicker, syncColorPicker } from '@umstack/core'
import type { AccessibilityProps, ColorPickerOptions, I18nContextValue, InputVariant, Radius, Size } from '@umstack/core'
import { useI18n } from './i18n.js'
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
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: ColorPickerProps, contextI18n: I18nContextValue): ColorPickerOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function ColorPicker(handle: Handle<ColorPickerProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-color-picker`
  const state = new ColorPickerState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectColorPicker(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      disconnect()
      root = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    const { variant = 'flat', size = 'md', radius, fullWidth = true } = props
    state.sync(fieldOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => { if (root) syncColorPicker(root, view) })
    return (
      <div class={cls('color-picker', props.class)} role="group" aria-label={view.groupLabel} aria-labelledby={view.groupLabelledby}
        data-variant={variant} data-size={size} data-radius={radius} data-full-width={fullWidth ? 'true' : undefined}
        data-disabled={props.disabled ? 'true' : undefined} data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}>
        {props.label && <label id={`${id}-label`} for={`${id}-input`} class="color-picker-label">{props.label}</label>}
        <div class="color-picker-field">
          <span class="color-picker-well" data-empty={view.paint ? undefined : 'true'} style={{ '--color-picker-value': view.paint }}>
            <input type="color" class="color-picker-native" aria-label={view.nativeLabel} value={view.nativeValue} disabled={view.locked} />
          </span>
          <input type="text" id={`${id}-input`} class="color-picker-input" dir="ltr" autoComplete="off" autoCapitalize="none" spellCheck={false}
            value={view.text} placeholder={props.placeholder} disabled={props.disabled} readOnly={props.readOnly}
            required={view.behavior === 'native' && props.required}
            aria-required={view.behavior === 'aria' && props.required ? 'true' : undefined}
            aria-label={view.inputLabel} aria-labelledby={props['aria-labelledby']} aria-describedby={view.describedBy}
            aria-invalid={view.error ? 'true' : undefined} />
        </div>
        {props.alpha && (
          <label class="color-picker-opacity" style={{ '--color-picker-opaque': view.paint && view.nativeValue }}>
            <span>{view.labels.opacity}</span>
            <input type="range" class="color-picker-range" min={0} max={100} value={String(view.opacity)} disabled={view.opacityLocked}
              aria-valuetext={view.opacityText} />
            <span class="color-picker-opacity-value" aria-hidden="true">{view.opacityText}</span>
          </label>
        )}
        {view.swatches.length > 0 && (
          <div class="color-picker-swatches" role="group" aria-label={view.labels.swatches}>
            {view.swatches.map(swatch => (
              <button key={swatch.value} type="button" class="color-picker-swatch" data-color-value={swatch.value}
                style={{ '--color-picker-value': swatch.value }} aria-label={swatch.label} aria-pressed={swatch.selected ? 'true' : 'false'}
                disabled={view.locked} />
            ))}
          </div>
        )}
        <input type="hidden" class="color-picker-value" name={props.name} value={view.value} disabled={props.disabled} />
        {props.description && <p id={`${id}-description`} class="color-picker-description">{props.description}</p>}
        <p id={`${id}-error`} class="color-picker-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="color-picker-status" role="status">{view.status}</p>
      </div>
    )
  }
}
