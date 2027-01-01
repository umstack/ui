import '@umstack/core/css/rating'
import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectRating, RatingState, syncRating } from '@umstack/core'
import type { I18nContextValue, RatingOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'

export type { RatingLabels, RatingVariant } from '@umstack/core'

type FieldOptions = Omit<RatingOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface RatingProps
  extends FieldOptions, Omit<JSX.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'children' | keyof FieldOptions> {
  onValueChange?: (value: number | null) => void
}

const STAR_PATH = 'M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z'
const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: RatingProps, i18n: I18nContextValue): RatingOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  max: props.max,
  variant: props.variant,
  allowClear: props.allowClear,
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

export function Rating(props: RatingProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'max', 'variant', 'allowClear', 'name', 'labels', 'i18n', 'required', 'disabled', 'readOnly',
    'label', 'description', 'errorMessage', 'validationBehavior', 'aria-label', 'aria-labelledby', 'aria-describedby',
    'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-rating`
  const state = untrack(() => new RatingState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLFieldSetElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncRating(root, current) })
  onConnected(flushChanges => connectRating(root!, state, {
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
      class={['rating', props.class]}
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      aria-describedby={view().describedBy}
      data-variant={view().variant}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <legend id={`${id}-label`} class="rating-label">{props.label}</legend>
      </Show>
      <div class="rating-row">
        <div class="rating-items">
          <For each={view().items} keyed={item => item.value}>
            {item => (
              <label
                for={item().id}
                class="rating-item"
                data-checked={item().checked ? 'true' : undefined}
                data-filled={item().filled ? 'true' : undefined}
              >
                <input
                  id={item().id}
                  type="radio"
                  name={view().inputName}
                  value={item().value}
                  class="rating-input"
                  checked={item().checked}
                  disabled={props.disabled}
                  required={view().required}
                  aria-label={item().label}
                />
                <Show
                  when={view().variant === 'star'}
                  fallback={<span class="rating-number" aria-hidden="true">{item().value}</span>}
                >
                  <svg class="rating-star-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d={STAR_PATH} fill={item().filled ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.75" />
                  </svg>
                </Show>
              </label>
            )}
          </For>
        </div>
        <Show when={view().canClear}>
          <button type="button" class="rating-clear" disabled={props.disabled}>{view().clearLabel}</button>
        </Show>
      </div>
      <Show when={props.description}>
        <p id={`${id}-description`} class="rating-description">{props.description}</p>
      </Show>
      <p id={`${id}-error`} class="rating-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="rating-status" role="status">{view().status}</p>
    </fieldset>
  )
}
