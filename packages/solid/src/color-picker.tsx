import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ColorPickerState, connectColorPicker, syncColorPicker } from '@umstack/core'
import type { ColorPickerOptions, ColorPickerSwatchView, I18nContextValue, InputVariant, Radius, Size } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'
import '@umstack/core/css/color-picker'

export type { ColorPickerLabels, ColorSwatch } from '@umstack/core'

type FieldOptions = Omit<ColorPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface ColorPickerProps extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'color' | 'children' | 'role' | keyof FieldOptions> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  placeholder?: string
  /** Receives `#rrggbb`, `#rrggbbaa` when `alpha` is on, or an empty string. */
  onValueChange?: (value: string) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: ColorPickerProps, i18n: I18nContextValue): ColorPickerOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  alpha: props.alpha,
  swatches: props.swatches,
  labels: props.labels,
  i18n,
  required: props.required,
  disabled: props.disabled,
  readOnly: props.readOnly,
  label: props.label,
  description: props.description,
  errorMessage: props.errorMessage,
  validationBehavior: props.validationBehavior,
  ariaLabel: text(props['aria-label']),
  ariaLabelledby: text(props['aria-labelledby']),
  ariaDescribedby: text(props['aria-describedby']),
})

export function ColorPicker(props: ColorPickerProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'alpha', 'swatches', 'labels', 'i18n', 'required', 'disabled', 'readOnly', 'label',
    'description', 'errorMessage', 'validationBehavior', 'aria-label', 'aria-labelledby', 'aria-describedby',
    'variant', 'size', 'radius', 'fullWidth', 'name', 'placeholder', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-color-picker`
  const state = untrack(() => new ColorPickerState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })
  const swatchValues = createMemo(() => view().swatches.map(swatch => swatch.value))

  createEffect(view, current => { if (root) syncColorPicker(root, current) })
  onConnected(flushChanges => connectColorPicker(root!, state, {
    onValueChange: value => props.onValueChange?.(value),
    render: () => {
      setVersion(value => value + 1)
      flushChanges()
    },
  }))

  return (
    <div
      {...rest}
      ref={node => {
        root = node
        untrack(() => { if (typeof props.ref === 'function') props.ref(node) })
      }}
      class={['color-picker', props.class]}
      role="group"
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      data-variant={props.variant ?? 'flat'}
      data-size={props.size ?? 'md'}
      data-radius={props.radius}
      data-full-width={props.fullWidth ?? true ? 'true' : undefined}
      data-disabled={props.disabled ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label id={`${id}-label`} for={`${id}-input`} class="color-picker-label">{props.label}</label>
      </Show>
      <div class="color-picker-field">
        <span class="color-picker-well" data-empty={view().paint ? undefined : 'true'} style={{ '--color-picker-value': view().paint }}>
          <input
            type="color"
            class="color-picker-native"
            aria-label={view().nativeLabel}
            value={view().nativeValue}
            disabled={view().locked}
          />
        </span>
        <input
          type="text"
          id={`${id}-input`}
          class="color-picker-input"
          dir="ltr"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          value={view().text}
          placeholder={props.placeholder}
          disabled={props.disabled}
          readonly={props.readOnly}
          required={view().behavior === 'native' && props.required}
          aria-required={view().behavior === 'aria' && props.required ? 'true' : undefined}
          aria-label={view().inputLabel}
          aria-labelledby={props['aria-labelledby']}
          aria-describedby={view().describedBy}
          aria-invalid={view().error ? 'true' : undefined}
        />
      </div>
      <Show when={props.alpha}>
        <label class="color-picker-opacity" style={{ '--color-picker-opaque': view().paint && view().nativeValue }}>
          <span>{view().labels.opacity}</span>
          <input
            type="range"
            class="color-picker-range"
            min="0"
            max="100"
            value={view().opacity}
            disabled={view().opacityLocked}
            aria-valuetext={view().opacityText}
          />
          <span class="color-picker-opacity-value" aria-hidden="true">{view().opacityText}</span>
        </label>
      </Show>
      <Show when={swatchValues().length > 0}>
        <div class="color-picker-swatches" role="group" aria-label={view().labels.swatches}>
          <For each={swatchValues()}>{value => {
            // Keyed by value, so a pressed button keeps focus when the selection changes.
            const swatch = createMemo<ColorPickerSwatchView>(previous => view().swatches.find(item => item.value === value) ?? previous!)
            return (
              <button
                type="button"
                class="color-picker-swatch"
                data-color-value={value}
                style={{ '--color-picker-value': value }}
                aria-label={swatch().label}
                aria-pressed={swatch().selected ? 'true' : 'false'}
                disabled={view().locked}
              />
            )
          }}</For>
        </div>
      </Show>
      <input type="hidden" class="color-picker-value" name={props.name} value={view().value} disabled={props.disabled} />
      <Show when={props.description}>
        <p id={`${id}-description`} class="color-picker-description">{props.description}</p>
      </Show>
      <p id={`${id}-error`} class="color-picker-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="color-picker-status" role="status">{view().status}</p>
    </div>
  )
}
