import '@umstack/core/css/ukrainian-name-field'
import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectUkrainianNameField, syncUkrainianNameField, UkrainianNameFieldState } from '@umstack/core'
import type { I18nContextValue, UkrainianNameFieldOptions, UkrainianNameValue } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'

export type { UkrainianNameFieldLabels, UkrainianNameValue } from '@umstack/core'

type FieldOptions = Omit<UkrainianNameFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface UkrainianNameFieldProps
  extends FieldOptions, Omit<JSX.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'children' | keyof FieldOptions> {
  onValueChange?: (value: UkrainianNameValue) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: UkrainianNameFieldProps, i18n: I18nContextValue): UkrainianNameFieldOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  name: props.name,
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

export function UkrainianNameField(props: UkrainianNameFieldProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'name', 'labels', 'i18n', 'required', 'disabled', 'readOnly',
    'label', 'description', 'errorMessage', 'validationBehavior', 'aria-label', 'aria-labelledby',
    'aria-describedby', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-uk-name`
  const state = untrack(() => new UkrainianNameFieldState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLFieldSetElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncUkrainianNameField(root, current) })
  onConnected(flushChanges => connectUkrainianNameField(root!, state, {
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
      class={['uk-name-field', props.class]}
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      aria-describedby={view().describedBy}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <legend id={`${id}-label`} class="uk-name-label">{props.label}</legend>
      </Show>
      <Show when={props.description}>
        <p id={`${id}-description`} class="uk-name-description">{props.description}</p>
      </Show>
      <div class="uk-name-parts">
        <For each={view().parts} keyed={part => part.key}>
          {part => (
            <div class="uk-name-part">
              <label for={part().id} class="uk-name-part-label">
                <span>{part().label}</span>
                <Show when={part().hint}><span class="uk-name-part-hint">{part().hint}</span></Show>
              </label>
              <input
                id={part().id}
                type="text"
                name={part().name}
                class="uk-name-input"
                data-name-part={part().key}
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
      <p id={`${id}-error`} class="uk-name-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <div class="uk-name-notice">
        <p class="uk-name-status" role="status">{view().status}</p>
        <Show when={view().canUndo}>
          <button type="button" class="uk-name-undo">{view().undoLabel}</button>
        </Show>
      </div>
    </fieldset>
  )
}
