import '@umstack/core/css/survey-grid'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectSurveyGrid, SurveyGridState, syncSurveyGrid } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, SurveyGridOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { SurveyGridLabels, SurveyQuestion, SurveyScaleOption } from '@umstack/core'

export interface SurveyGridProps
  extends AccessibilityProps, Omit<SurveyGridOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: Record<string, string>) => void
  class?: string
  mix?: MixValue<HTMLFieldSetElement>
}

const fieldOptions = (props: SurveyGridProps, contextI18n: I18nContextValue): SurveyGridOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function SurveyGrid(handle: Handle<SurveyGridProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-survey-grid`
  const state = new SurveyGridState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLFieldSetElement | undefined
  const bind = ref((node: HTMLFieldSetElement, signal) => {
    root = node
    const disconnect = connectSurveyGrid(node, state, {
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
    state.sync(fieldOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => { if (root) syncSurveyGrid(root, view) })
    return (
      <fieldset
        class={cls('survey-grid', props.class)}
        aria-label={view.groupLabel}
        aria-labelledby={view.groupLabelledby}
        aria-describedby={view.describedBy}
        data-disabled={props.disabled ? 'true' : undefined}
        data-readonly={props.readOnly ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <legend id={`${id}-label`} class="survey-grid-label">{props.label}</legend>}
        {props.description && <p id={`${id}-description`} class="survey-grid-description">{props.description}</p>}
        <table class="survey-grid-table">
          <thead class="survey-grid-head">
            <tr>
              <th scope="col">{view.questionColumnLabel}</th>
              {view.scale.map(opt => <th key={opt.value} scope="col">{opt.label}</th>)}
            </tr>
          </thead>
          <tbody class="survey-grid-body">
            {view.rows.map(row => (
              <tr key={row.id} class="survey-grid-row" data-question-row={row.id}>
                <th scope="row" class="survey-grid-question">
                  {row.label}
                  {row.description && <span class="survey-grid-question-desc">{row.description}</span>}
                </th>
                {row.cells.map(cell => (
                  <td key={cell.value} class="survey-grid-cell">
                    <label for={cell.id} class="survey-grid-choice">
                      <input
                        id={cell.id}
                        type="radio"
                        name={cell.inputName}
                        value={cell.value}
                        class="survey-grid-radio"
                        data-question-id={cell.questionId}
                        checked={cell.checked}
                        disabled={cell.disabled}
                        required={view.behavior === 'native' && cell.required}
                        aria-label={cell.ariaLabel}
                      />
                      <span class="survey-grid-mobile-label">{cell.scaleLabel}</span>
                    </label>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p id={`${id}-error`} class="survey-grid-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="survey-grid-status" role="status">{view.status}</p>
      </fieldset>
    )
  }
}
