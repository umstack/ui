import '@umstack/core/css/choice-cards'
import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ChoiceCardsState, connectChoiceCards, syncChoiceCards } from '@umstack/core'
import type { ChoiceCardsOptions, I18nContextValue } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'

export type { ChoiceCardOption, ChoiceCardsLabels, ChoiceCardsMode } from '@umstack/core'

type FieldOptions = Omit<ChoiceCardsOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface ChoiceCardsProps
  extends FieldOptions, Omit<JSX.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'children' | keyof FieldOptions> {
  onValueChange?: (value: string[]) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: ChoiceCardsProps, i18n: I18nContextValue): ChoiceCardsOptions => ({
  options: props.options,
  selectionMode: props.selectionMode,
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

export function ChoiceCards(props: ChoiceCardsProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'options', 'selectionMode', 'value', 'defaultValue', 'name', 'labels', 'i18n', 'required', 'disabled',
    'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior', 'aria-label', 'aria-labelledby',
    'aria-describedby', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-choice-cards`
  const state = untrack(() => new ChoiceCardsState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLFieldSetElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncChoiceCards(root, current) })
  onConnected(flushChanges => connectChoiceCards(root!, state, {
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
      class={['choice-cards', props.class]}
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      aria-describedby={view().describedBy}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <legend id={`${id}-label`} class="choice-cards-label">{props.label}</legend>
      </Show>
      <Show when={props.description}>
        <p id={`${id}-description`} class="choice-cards-description">{props.description}</p>
      </Show>
      <div class="choice-cards-grid">
        <For each={view().items} keyed={item => item.value}>
          {item => (
            // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- Solid uses for= and wraps the nested input with card text
            <label
              for={item().id}
              class="choice-card"
              data-checked={item().checked ? 'true' : undefined}
              data-disabled={item().disabled ? 'true' : undefined}
            >
              <Show when={item().imageSrc}>
                <img class="choice-card-media" src={item().imageSrc} alt={item().imageAlt} />
              </Show>
              <div class="choice-card-body">
                <div class="choice-card-top">
                  <div class="choice-card-heading">
                    <span class="choice-card-title">{item().title}</span>
                    <Show when={item().badge}><span class="choice-card-badge">{item().badge}</span></Show>
                  </div>
                  <input
                    id={item().id}
                    type={item().inputType}
                    name={item().inputName}
                    value={item().value}
                    class="choice-card-input"
                    checked={item().checked}
                    disabled={item().disabled}
                    required={view().required && !item().disabled}
                  />
                </div>
                <Show when={item().description}>
                  <span class="choice-card-description">{item().description}</span>
                </Show>
              </div>
            </label>
          )}
        </For>
      </div>
      <p id={`${id}-error`} class="choice-cards-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="choice-cards-status" role="status">{view().status}</p>
    </fieldset>
  )
}
