import { createEffect, createMemo, createSignal, createUniqueId, flush, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectWeekPicker, syncWeekPicker, WeekPickerState } from '@umstack/core'
import type { I18nContextValue, SemanticColor, WeekPickerOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/week-picker'

export type { WeekPickerLabels } from '@umstack/core'

type FieldOptions = Omit<WeekPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface WeekPickerProps extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'color' | 'children' | 'role' | keyof FieldOptions> {
  color?: SemanticColor
  name?: string
  onValueChange?: (value: string) => void
  onFocusChange?: (date: string) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: WeekPickerProps, i18n: I18nContextValue): WeekPickerOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  focusedValue: props.focusedValue,
  defaultFocusedValue: props.defaultFocusedValue,
  min: props.min,
  max: props.max,
  unavailableWeeks: props.unavailableWeeks,
  isWeekUnavailable: props.isWeekUnavailable,
  locale: props.locale,
  today: props.today,
  firstDayOfWeek: props.firstDayOfWeek,
  fixedWeeks: props.fixedWeeks,
  clearable: props.clearable,
  required: props.required,
  disabled: props.disabled,
  readOnly: props.readOnly,
  label: props.label,
  description: props.description,
  errorMessage: props.errorMessage,
  validationBehavior: props.validationBehavior,
  labels: props.labels,
  i18n: props.i18n ?? i18n,
  ariaLabel: text(props['aria-label']),
  ariaLabelledby: text(props['aria-labelledby']),
  ariaDescribedby: text(props['aria-describedby']),
})

export function WeekPicker(props: WeekPickerProps) {
  const rest = omit(
    props,
    'value', 'defaultValue', 'focusedValue', 'defaultFocusedValue', 'min', 'max', 'unavailableWeeks', 'isWeekUnavailable',
    'locale', 'today', 'firstDayOfWeek', 'fixedWeeks', 'clearable', 'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior', 'labels', 'i18n',
    'aria-label', 'aria-labelledby', 'aria-describedby', 'color', 'name', 'onValueChange', 'onFocusChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-week-picker`
  const contextI18n = useI18n()
  const state = untrack(() => new WeekPickerState(id, fieldOptions(props, contextI18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, contextI18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncWeekPicker(root, current) })
  onSettled(() => {
    // Connecting renders once itself, and Solid does not allow a flush inside this callback.
    let connected = false
    const disconnect = connectWeekPicker(root!, state, {
      onValueChange: value => props.onValueChange?.(value),
      onFocusChange: date => props.onFocusChange?.(date),
      render: () => { setVersion(v => v + 1); if (connected) flush() },
    })
    connected = true
    return disconnect
  })

  return (
    <div
      {...rest}
      ref={node => { root = node; untrack(() => { if (typeof props.ref === 'function') props.ref(node) }) }}
      class={['week-picker', props.class]}
      role="group"
      aria-label={view().groupLabel}
      aria-labelledby={props['aria-labelledby']}
      aria-describedby={view().describedBy}
      aria-disabled={props.disabled ? 'true' : undefined}
      data-color={props.color ?? 'primary'}
      data-disabled={props.disabled ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}><span class="week-picker-label">{props.label}</span></Show>
      <div class="week-picker-header">
        <button type="button" class="week-picker-nav" data-week-nav="-1" aria-label={view().previousMonthLabel} disabled={view().previousDisabled}>‹</button>
        <div class="week-picker-title" aria-live="polite" aria-atomic="true">{view().title}</div>
        <button type="button" class="week-picker-nav" data-week-nav="1" aria-label={view().nextMonthLabel} disabled={view().nextDisabled}>›</button>
      </div>
      <table class="week-picker-grid" role="grid" aria-label={view().title} aria-readonly={props.readOnly ? 'true' : undefined}>
        <thead>
          <tr>
            <th scope="col" class="week-picker-week-col">{view().weekHeader}</th>
            <For each={view().weekdays} keyed={false}>{wd => <th scope="col" abbr={wd().long}>{wd().short}</th>}</For>
          </tr>
        </thead>
        <tbody>
          <For each={view().rows} keyed={false}>{row => (
            <tr>
              <th scope="row" class="week-picker-week-col">
                <button
                  type="button"
                  class="week-picker-week-btn"
                  data-week-row={row().week}
                  tabindex={-1}
                  aria-label={row().weekLabel}
                  disabled={row().disabled}
                  aria-disabled={row().disabled || row().unavailable ? 'true' : undefined}
                  data-selected={row().selected ? 'true' : undefined}
                  data-unavailable={row().unavailable ? 'true' : undefined}
                >
                  {row().weekText}
                </button>
              </th>
              <For each={row().days} keyed={false}>{day => (
                <td aria-selected={day().selected ? 'true' : 'false'}>
                  <button
                    type="button"
                    class="week-picker-day"
                    data-week-date={day().date}
                    data-week={day().week}
                    tabindex={day().focused && !day().disabled ? 0 : -1}
                    disabled={day().disabled}
                    aria-disabled={day().disabled || day().unavailable ? 'true' : undefined}
                    aria-label={day().label}
                    aria-current={day().today ? 'date' : undefined}
                    data-selected={day().selected ? 'true' : undefined}
                    data-today={day().today ? 'true' : undefined}
                    data-outside={day().outside ? 'true' : undefined}
                    data-unavailable={day().unavailable ? 'true' : undefined}
                  >
                    {day().text}
                  </button>
                </td>
              )}</For>
            </tr>
          )}</For>
        </tbody>
      </table>
      <Show when={view().summary || view().canClear}>
        <div class="week-picker-footer">
          <span class="week-picker-summary">{view().summary}</span>
          <Show when={view().canClear}>
            <button type="button" class="week-picker-clear" data-week-clear="">{view().clearLabel}</button>
          </Show>
        </div>
      </Show>
      <div class="week-picker-helper">
        <Show when={props.description}><p id={`${id}-description`} class="week-picker-description">{props.description}</p></Show>
        <p id={`${id}-error`} class="week-picker-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      </div>
      <p class="week-picker-status" role="status">{view().status}</p>
      <input type="hidden" class="week-picker-value" name={props.name} value={view().value} disabled={props.disabled} />
      <input type="text" class="week-picker-proxy" tabindex={-1} aria-hidden="true" value={view().value} disabled={props.disabled} required={view().behavior === 'native' && props.required && !props.readOnly} />
    </div>
  )
}
