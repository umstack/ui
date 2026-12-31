import { createEffect, createMemo, createSignal, createUniqueId, flush, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectMonthPicker, MonthPickerState, syncMonthPicker } from '@umstack/core'
import type { I18nContextValue, MonthPickerOptions, SemanticColor } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/month-picker'

export type { MonthPickerLabels } from '@umstack/core'

type FieldOptions = Omit<MonthPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface MonthPickerProps extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'color' | 'children' | 'role' | keyof FieldOptions> {
  color?: SemanticColor
  name?: string
  onValueChange?: (value: string) => void
  onFocusChange?: (value: string) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: MonthPickerProps, i18n: I18nContextValue): MonthPickerOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  focusedValue: props.focusedValue,
  defaultFocusedValue: props.defaultFocusedValue,
  min: props.min,
  max: props.max,
  unavailableMonths: props.unavailableMonths,
  isMonthUnavailable: props.isMonthUnavailable,
  locale: props.locale,
  today: props.today,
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

export function MonthPicker(props: MonthPickerProps) {
  const rest = omit(
    props,
    'value', 'defaultValue', 'focusedValue', 'defaultFocusedValue', 'min', 'max', 'unavailableMonths', 'isMonthUnavailable',
    'locale', 'today', 'clearable', 'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior', 'labels', 'i18n',
    'aria-label', 'aria-labelledby', 'aria-describedby', 'color', 'name', 'onValueChange', 'onFocusChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-month-picker`
  const contextI18n = useI18n()
  const state = untrack(() => new MonthPickerState(id, fieldOptions(props, contextI18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, contextI18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncMonthPicker(root, current) })
  onSettled(() => {
    // Connecting renders once itself, and Solid does not allow a flush inside this callback.
    let connected = false
    const disconnect = connectMonthPicker(root!, state, {
      onValueChange: value => props.onValueChange?.(value),
      onFocusChange: value => props.onFocusChange?.(value),
      render: () => { setVersion(v => v + 1); if (connected) flush() },
    })
    connected = true
    return disconnect
  })

  return (
    <div
      {...rest}
      ref={node => { root = node; untrack(() => { if (typeof props.ref === 'function') props.ref(node) }) }}
      class={['month-picker', props.class]}
      role="group"
      aria-label={view().groupLabel}
      aria-labelledby={props['aria-labelledby']}
      aria-describedby={view().describedBy}
      aria-disabled={props.disabled ? 'true' : undefined}
      data-color={props.color ?? 'primary'}
      data-disabled={props.disabled ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}><span class="month-picker-label">{props.label}</span></Show>
      <div class="month-picker-header">
        <button type="button" class="month-picker-nav" data-month-nav="-1" aria-label={view().previousYearLabel} disabled={view().previousDisabled}>‹</button>
        <input type="number" class="month-picker-year" aria-label={view().yearLabel} min={view().minYear} max={view().maxYear} value={String(view().year)} disabled={props.disabled} />
        <button type="button" class="month-picker-nav" data-month-nav="1" aria-label={view().nextYearLabel} disabled={view().nextDisabled}>›</button>
      </div>
      <table class="month-picker-grid" role="grid" aria-label={view().gridLabel} aria-readonly={props.readOnly ? 'true' : undefined}>
        <tbody>
          <For each={view().rows} keyed={false}>{row => (
            <tr>
              <For each={row()} keyed={false}>{cell => (
                <td aria-selected={cell().selected ? 'true' : 'false'}>
                  <button
                    type="button"
                    class="month-picker-cell"
                    data-month={cell().value}
                    tabindex={cell().focused && !cell().disabled ? 0 : -1}
                    disabled={cell().disabled}
                    aria-disabled={cell().disabled || cell().unavailable ? 'true' : undefined}
                    aria-label={cell().label}
                    aria-current={cell().current ? 'date' : undefined}
                    data-selected={cell().selected ? 'true' : undefined}
                    data-current={cell().current ? 'true' : undefined}
                    data-unavailable={cell().unavailable ? 'true' : undefined}
                  >
                    {cell().text}
                  </button>
                </td>
              )}</For>
            </tr>
          )}</For>
        </tbody>
      </table>
      <Show when={view().canClear}>
        <div class="month-picker-footer">
          <button type="button" class="month-picker-clear" data-month-clear="">{view().clearLabel}</button>
        </div>
      </Show>
      <div class="month-picker-helper">
        <Show when={props.description}><p id={`${id}-description`} class="month-picker-description">{props.description}</p></Show>
        <p id={`${id}-error`} class="month-picker-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      </div>
      <p class="month-picker-status" role="status">{view().status}</p>
      <input type="hidden" class="month-picker-value" name={props.name} value={view().value} disabled={props.disabled} />
      <input type="text" class="month-picker-proxy" tabindex={-1} aria-hidden="true" value={view().value} disabled={props.disabled} required={view().behavior === 'native' && props.required && !props.readOnly} />
    </div>
  )
}
