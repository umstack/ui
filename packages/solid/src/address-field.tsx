import '@umstack/core/css/address-field'
import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { AddressFieldState, connectAddressField, syncAddressField } from '@umstack/core'
import type { AddressFieldOptions, AddressValue, I18nContextValue } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'

export type { AddressFieldLabels, AddressValue } from '@umstack/core'

type FieldOptions = Omit<AddressFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface AddressFieldProps
  extends FieldOptions, Omit<JSX.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'children' | keyof FieldOptions> {
  onValueChange?: (value: AddressValue) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: AddressFieldProps, i18n: I18nContextValue): AddressFieldOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  name: props.name,
  autocompleteSection: props.autocompleteSection,
  postcodePattern: props.postcodePattern,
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

export function AddressField(props: AddressFieldProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'name', 'autocompleteSection', 'postcodePattern', 'labels', 'i18n', 'required', 'disabled',
    'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior', 'aria-label', 'aria-labelledby',
    'aria-describedby', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-address-field`
  const state = untrack(() => new AddressFieldState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLFieldSetElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncAddressField(root, current) })
  onConnected(flushChanges => connectAddressField(root!, state, {
    onValueChange: value => props.onValueChange?.(value),
    render: () => {
      setVersion(v => v + 1)
      flushChanges()
    },
  }))

  return (
    <fieldset
      {...rest}
      ref={node => {
        root = node
        untrack(() => { if (typeof props.ref === 'function') props.ref(node) })
      }}
      class={['address-field', props.class]}
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      aria-describedby={view().describedBy}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <legend id={`${id}-label`} class="address-field-label">{props.label}</legend>
      </Show>
      <Show when={props.description}>
        <p id={`${id}-description`} class="address-field-description">{props.description}</p>
      </Show>
      <div class="address-field-grid">
        <For each={view().parts} keyed={part => part.key}>
          {part => (
            <div class="address-field-part">
              <label for={part().id} class="address-field-part-label">{part().label}</label>
              <input
                id={part().id}
                type="text"
                inputmode={part().inputMode}
                name={part().name}
                class="address-field-input"
                data-address-part={part().key}
                autocomplete={part().autocomplete}
                value={part().value}
                disabled={props.disabled}
                readonly={props.readOnly}
                required={view().behavior === 'native' && part().required}
                aria-required={view().behavior === 'aria' && part().required ? 'true' : undefined}
                aria-invalid={part().invalid ? 'true' : undefined}
                aria-describedby={part().describedBy}
              />
            </div>
          )}
        </For>
      </div>
      <p id={`${id}-error`} class="address-field-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
    </fieldset>
  )
}
