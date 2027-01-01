import '@umstack/core/css/survey-grid'
import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectSurveyGrid, SurveyGridState, syncSurveyGrid } from '@umstack/core'
import type { I18nContextValue, SurveyGridOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'

export type { SurveyGridLabels, SurveyQuestion, SurveyScaleOption } from '@umstack/core'

type FieldOptions = Omit<SurveyGridOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface SurveyGridProps
  extends FieldOptions, Omit<JSX.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'children' | keyof FieldOptions> {
  onValueChange?: (value: Record<string, string>) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: SurveyGridProps, i18n: I18nContextValue): SurveyGridOptions => ({
  questions: props.questions,
  scale: props.scale,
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

export function SurveyGrid(props: SurveyGridProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'questions', 'scale', 'value', 'defaultValue', 'name', 'labels', 'i18n', 'required', 'disabled', 'readOnly',
    'label', 'description', 'errorMessage', 'validationBehavior', 'aria-label', 'aria-labelledby',
    'aria-describedby', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-survey-grid`
  const state = untrack(() => new SurveyGridState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLFieldSetElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncSurveyGrid(root, current) })
  onConnected(flushChanges => connectSurveyGrid(root!, state, {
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
      class={['survey-grid', props.class]}
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      aria-describedby={view().describedBy}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <legend id={`${id}-label`} class="survey-grid-label">{props.label}</legend>
      </Show>
      <Show when={props.description}>
        <p id={`${id}-description`} class="survey-grid-description">{props.description}</p>
      </Show>
      <table class="survey-grid-table">
        <thead class="survey-grid-head">
          <tr>
            <th scope="col">{view().questionColumnLabel}</th>
            <For each={view().scale} keyed={false}>{opt => <th scope="col">{opt().label}</th>}</For>
          </tr>
        </thead>
        <tbody class="survey-grid-body">
          <For each={view().rows} keyed={row => row.id}>
            {row => (
              <tr class="survey-grid-row" data-question-row={row().id}>
                <th scope="row" class="survey-grid-question">
                  {row().label}
                  <Show when={row().description}><span class="survey-grid-question-desc">{row().description}</span></Show>
                </th>
                <For each={row().cells} keyed={cell => cell.value}>
                  {cell => (
                    <td class="survey-grid-cell">
                      <label for={cell().id} class="survey-grid-choice">
                        <input
                          id={cell().id}
                          type="radio"
                          name={cell().inputName}
                          value={cell().value}
                          class="survey-grid-radio"
                          data-question-id={cell().questionId}
                          checked={cell().checked}
                          disabled={cell().disabled}
                          required={view().behavior === 'native' && cell().required}
                          aria-label={cell().ariaLabel}
                        />
                        <span class="survey-grid-mobile-label">{cell().scaleLabel}</span>
                      </label>
                    </td>
                  )}
                </For>
              </tr>
            )}
          </For>
        </tbody>
      </table>
      <p id={`${id}-error`} class="survey-grid-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="survey-grid-status" role="status">{view().status}</p>
    </fieldset>
  )
}
