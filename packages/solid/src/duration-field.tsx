import { createEffect, createMemo, createSignal, createUniqueId, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectDurationField, DurationFieldState, syncDurationField } from '@umstack/core'
import type { DurationFieldOptions, I18nContextValue, InputVariant, LabelPlacement, Radius, SemanticColor, Size } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'
import '@umstack/core/css/number-input'
import '@umstack/core/css/duration-field'

export type { DurationFieldLabels } from '@umstack/core'

type FieldOptions = Omit<DurationFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface DurationFieldProps extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'color' | 'children' | 'role' | keyof FieldOptions> {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  labelPlacement?: LabelPlacement
  hideStepper?: boolean
  fullWidth?: boolean
  name?: string
  minutesName?: string
  onValueChange?: (value: string, minutes: number | null) => void
  onMinutesChange?: (minutes: number | null) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: DurationFieldProps, i18n: I18nContextValue): DurationFieldOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  minutes: props.minutes,
  defaultMinutes: props.defaultMinutes,
  min: props.min,
  max: props.max,
  step: props.step,
  allowZero: props.allowZero,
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

export function DurationField(props: DurationFieldProps) {
  const rest = omit(
    props,
    'value', 'defaultValue', 'minutes', 'defaultMinutes', 'min', 'max', 'step', 'allowZero', 'clearable',
    'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior', 'labels', 'i18n',
    'aria-label', 'aria-labelledby', 'aria-describedby', 'variant', 'color', 'size', 'radius', 'labelPlacement', 'hideStepper', 'fullWidth',
    'name', 'minutesName', 'onValueChange', 'onMinutesChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-duration-field`
  const contextI18n = useI18n()
  const state = untrack(() => new DurationFieldState(id, fieldOptions(props, contextI18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, contextI18n()))
    return state.view
  })
  const inside = () => props.labelPlacement === 'inside'

  createEffect(view, current => { if (root) syncDurationField(root, current) })
  onConnected(flushChanges => connectDurationField(root!, state, {
    onValueChange: (value, minutes) => props.onValueChange?.(value, minutes),
    onMinutesChange: minutes => props.onMinutesChange?.(minutes),
    render: () => { setVersion(v => v + 1); flushChanges() },
  }))

  const FieldLabel = () => <label for={`${id}-hours`} class="number-input-label">{props.label}</label>
  const StepButton = (btn: { step: '1' | '-1'; label: string; path: string }) => (
    <button type="button" class="number-input-stepper" data-duration-step={btn.step} aria-label={btn.label} disabled={props.disabled}>
      <svg class="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d={btn.path} />
      </svg>
    </button>
  )

  return (
    <div
      {...rest}
      ref={node => { root = node; untrack(() => { if (typeof props.ref === 'function') props.ref(node) }) }}
      class={['number-input-wrapper duration-field', props.class]}
      data-variant={props.variant ?? 'flat'}
      data-color={props.color ?? 'default'}
      data-size={props.size ?? 'md'}
      data-radius={props.radius}
      data-label-placement={props.labelPlacement ?? 'outside'}
      data-full-width={props.fullWidth ?? true ? 'true' : undefined}
      data-disabled={props.disabled ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label && !inside()}><FieldLabel /></Show>
      <div class="number-input-field-wrapper">
        <Show when={props.label && inside()}><FieldLabel /></Show>
        <div class="number-input-inner-wrapper">
          <div class="duration-field-segments" role="group" aria-label={view().groupLabel} aria-labelledby={props['aria-labelledby']}>
            <input
              id={`${id}-hours`}
              type="text"
              inputmode="numeric"
              role="spinbutton"
              class="duration-field-part"
              data-duration-part="hours"
              autocomplete="off"
              placeholder="0"
              value={view().hoursText}
              disabled={props.disabled}
              readonly={props.readOnly}
              aria-label={view().hoursLabel}
              aria-describedby={view().describedBy}
              aria-invalid={view().error ? 'true' : undefined}
              aria-required={view().behavior === 'aria' && props.required ? 'true' : undefined}
              aria-valuemin={0}
              aria-valuenow={view().minutes !== null ? view().hoursValue : undefined}
            />
            <span class="duration-field-unit" aria-hidden="true">{view().hoursUnit}</span>
            <input
              id={`${id}-minutes`}
              type="text"
              inputmode="numeric"
              role="spinbutton"
              class="duration-field-part"
              data-duration-part="minutes"
              autocomplete="off"
              placeholder="00"
              value={view().minutesPartText}
              disabled={props.disabled}
              readonly={props.readOnly}
              aria-label={view().minutesLabel}
              aria-describedby={view().describedBy}
              aria-invalid={view().error ? 'true' : undefined}
              aria-required={view().behavior === 'aria' && props.required ? 'true' : undefined}
              aria-valuemin={0}
              aria-valuemax={59}
              aria-valuenow={view().minutes !== null ? view().minutesValue : undefined}
            />
            <span class="duration-field-unit" aria-hidden="true">{view().minutesUnit}</span>
          </div>
          <Show when={view().canClear}>
            <button type="button" class="duration-field-clear" data-duration-clear="" aria-label={view().clearLabel}>×</button>
          </Show>
          <Show when={!props.hideStepper && !props.readOnly}>
            <div class="number-input-stepper-wrapper">
              <StepButton step="1" label={view().increaseLabel} path="M6 14l6-6 6 6" />
              <StepButton step="-1" label={view().decreaseLabel} path="M6 10l6 6 6-6" />
            </div>
          </Show>
        </div>
      </div>
      <div class="duration-field-helper">
        <Show when={props.description}><p id={`${id}-description`} class="duration-field-description">{props.description}</p></Show>
        <p id={`${id}-error`} class="duration-field-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      </div>
      <p class="duration-field-status" role="status">{view().status}</p>
      <input type="hidden" class="duration-field-value" name={props.name} value={view().value} disabled={props.disabled} />
      <input type="hidden" class="duration-field-minutes-value" name={props.minutesName} value={view().minutesText} disabled={props.disabled} />
      <input type="text" class="duration-field-proxy" tabindex={-1} aria-hidden="true" value={view().value} disabled={props.disabled} required={view().behavior === 'native' && props.required && !props.readOnly} />
    </div>
  )
}
