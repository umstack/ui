import '@umstack/core/css/cascading-select'
import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { CascadingSelectState, connectCascadingSelect, syncCascadingSelect } from '@umstack/core'
import type { CascadingSelectOptions, I18nContextValue } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'

export type { CascadingSelectLabels, CascadingSelectLevel, CascadingSelectOption } from '@umstack/core'

type FieldOptions = Omit<CascadingSelectOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface CascadingSelectProps
  extends FieldOptions, Omit<JSX.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'children' | keyof FieldOptions> {
  onValueChange?: (value: string[]) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: CascadingSelectProps, i18n: I18nContextValue): CascadingSelectOptions => ({
  levels: props.levels,
  value: props.value,
  defaultValue: props.defaultValue,
  name: props.name,
  loadLevel: props.loadLevel,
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

export function CascadingSelect(props: CascadingSelectProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'levels', 'value', 'defaultValue', 'name', 'loadLevel', 'labels', 'i18n', 'required', 'disabled', 'readOnly',
    'label', 'description', 'errorMessage', 'validationBehavior', 'aria-label', 'aria-labelledby', 'aria-describedby',
    'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-cascading-select`
  const state = untrack(() => new CascadingSelectState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLFieldSetElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncCascadingSelect(root, current) })
  onConnected(flushChanges => connectCascadingSelect(root!, state, {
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
      class={['cascading-select', props.class]}
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      aria-describedby={view().describedBy}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <legend id={`${id}-label`} class="cascading-select-label">{props.label}</legend>
      </Show>
      <Show when={props.description}>
        <p id={`${id}-description`} class="cascading-select-description">{props.description}</p>
      </Show>
      <div class="cascading-select-levels">
        <For each={view().levels} keyed={level => level.id}>
          {level => (
            <div class="cascading-select-level" data-status={level().status}>
              <label for={level().selectId} class="cascading-select-level-label">{level().label}</label>
              <select
                id={level().selectId}
                name={level().hiddenValue === undefined ? level().name : undefined}
                class="cascading-select-control"
                data-level-index={level().index}
                value={level().value}
                disabled={level().selectDisabled}
                required={view().behavior === 'native' && level().required}
                aria-required={view().behavior === 'aria' && level().required ? 'true' : undefined}
                aria-busy={level().busy ? 'true' : undefined}
                aria-invalid={level().error ? 'true' : undefined}
              >
                <option value="">{level().placeholder}</option>
                <For each={level().options} keyed={false}>
                  {opt => <option value={opt().value} disabled={opt().disabled}>{opt().label}</option>}
                </For>
              </select>
              <Show when={level().error}>
                <div class="cascading-select-level-error">
                  <span class="cascading-select-level-error-text">{level().error}</span>
                  <button
                    type="button"
                    class="cascading-select-retry"
                    data-cascade-retry={level().index}
                    disabled={props.disabled || props.readOnly}
                  >
                    {level().retryLabel}
                  </button>
                </div>
              </Show>
              <Show when={level().emptyText}>
                <span class="cascading-select-empty">{level().emptyText}</span>
              </Show>
              <Show when={level().hiddenValue !== undefined}>
                <input type="hidden" name={level().name} value={level().hiddenValue} />
              </Show>
            </div>
          )}
        </For>
      </div>
      <p id={`${id}-error`} class="cascading-select-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="cascading-select-status" role="status">{view().status}</p>
    </fieldset>
  )
}
