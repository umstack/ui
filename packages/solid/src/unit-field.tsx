import '@umstack/core/css/unit-field'
import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectUnitField, syncUnitField, UnitFieldState } from '@umstack/core'
import type { I18nContextValue, InputVariant, UnitFieldOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'

export type { UnitFieldLabels, UnitOption } from '@umstack/core'

type FieldOptions = Omit<UnitFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface UnitFieldProps
  extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: InputVariant
  name?: string
  unitName?: string
  placeholder?: string
  onValueChange?: (value: string) => void
  onUnitChange?: (unit: string) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: UnitFieldProps, i18n: I18nContextValue): UnitFieldOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  unit: props.unit,
  defaultUnit: props.defaultUnit,
  unitSymbol: props.unitSymbol,
  unitLabel: props.unitLabel,
  units: props.units,
  min: props.min,
  max: props.max,
  step: props.step,
  allowNegative: props.allowNegative,
  locale: props.locale,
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

export function UnitField(props: UnitFieldProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'unit', 'defaultUnit', 'unitSymbol', 'unitLabel', 'units', 'min', 'max', 'step',
    'allowNegative', 'locale', 'labels', 'i18n', 'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage',
    'validationBehavior', 'aria-label', 'aria-labelledby', 'aria-describedby', 'variant', 'name', 'unitName',
    'placeholder', 'onValueChange', 'onUnitChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-unit-field`
  const state = untrack(() => new UnitFieldState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncUnitField(root, current) })
  onConnected(flushChanges => connectUnitField(root!, state, {
    onValueChange: value => props.onValueChange?.(value),
    onUnitChange: unit => props.onUnitChange?.(unit),
    render: () => {
      setVersion(v => v + 1)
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
      class={['unit-field', props.class]}
      data-variant={props.variant ?? 'flat'}
      data-disabled={props.disabled ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label for={`${id}-input`} class="unit-field-label">{props.label}</label>
      </Show>
      <div class="unit-field-box">
        <input
          type="text"
          inputmode="decimal"
          id={`${id}-input`}
          class="unit-field-input"
          autocomplete="off"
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
        <Show
          when={view().units.length > 0}
          fallback={<Show when={view().symbol}><span class="unit-field-symbol" aria-hidden="true">{view().symbol}</span></Show>}
        >
          <select class="unit-field-select" aria-label={view().unitSelectLabel} value={view().unit} disabled={view().locked}>
            <For each={view().units} keyed={false}>{opt => <option value={opt().value}>{opt().symbol}</option>}</For>
          </select>
        </Show>
      </div>
      <div class="unit-field-helper">
        <Show when={props.description}>
          <p id={`${id}-description`} class="unit-field-description">{props.description}</p>
        </Show>
        <p id={`${id}-error`} class="unit-field-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      </div>
      <Show when={view().units.length === 0 && view().unitName}>
        <span id={`${id}-unit`} class="unit-field-note">{view().unitName}</span>
      </Show>
      <p class="unit-field-status" role="status">{view().status}</p>
      <input type="hidden" class="unit-field-value" name={props.name} value={view().value} disabled={props.disabled} />
      <input type="hidden" class="unit-field-unit-value" name={props.unitName} value={view().unit} disabled={props.disabled} />
    </div>
  )
}
