import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectDurationField, DurationFieldState, syncDurationField } from '@umstack/core'
import type { AccessibilityProps, DurationFieldOptions, I18nContextValue, InputVariant, LabelPlacement, Radius, SemanticColor, Size } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/number-input'
import '@umstack/core/css/duration-field'

export type { DurationFieldLabels } from '@umstack/core'

export interface DurationFieldProps
  extends AccessibilityProps, Omit<DurationFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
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
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: DurationFieldProps, i18n: I18nContextValue): DurationFieldOptions => ({
  ...props,
  i18n: props.i18n ?? i18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

function stepButton(step: '1' | '-1', label: string, path: string, disabled: boolean | undefined) {
  return (
    <button type="button" class="number-input-stepper" data-duration-step={step} aria-label={label} disabled={disabled}>
      <svg class="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d={path} />
      </svg>
    </button>
  )
}

export function DurationField(handle: Handle<DurationFieldProps>) {
  const id = `${handle.id}-duration-field`
  const contextI18n = useI18n(handle)
  const state = new DurationFieldState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectDurationField(node, state, {
      onValueChange: (value, minutes) => handle.props.onValueChange?.(value, minutes),
      onMinutesChange: minutes => handle.props.onMinutesChange?.(minutes),
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      disconnect()
      root = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    const { variant = 'flat', color = 'default', size = 'md', radius, labelPlacement = 'outside', fullWidth = true, disabled } = props
    state.sync(fieldOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => { if (root) syncDurationField(root, view) })
    const inside = labelPlacement === 'inside'
    const label = props.label ? <label for={`${id}-hours`} class="number-input-label">{props.label}</label> : null

    return (
      <div
        class={cls('number-input-wrapper', 'duration-field', props.class)}
        data-variant={variant}
        data-color={color}
        data-size={size}
        data-radius={radius}
        data-label-placement={labelPlacement}
        data-full-width={fullWidth ? 'true' : undefined}
        data-disabled={disabled ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {!inside && label}
        <div class="number-input-field-wrapper">
          {inside && label}
          <div class="number-input-inner-wrapper">
            <div class="duration-field-segments" role="group" aria-label={view.groupLabel} aria-labelledby={props['aria-labelledby']}>
              <input
                id={`${id}-hours`}
                type="text"
                inputMode="numeric"
                role="spinbutton"
                class="duration-field-part"
                data-duration-part="hours"
                autoComplete="off"
                placeholder="0"
                value={view.hoursText}
                disabled={disabled}
                readOnly={props.readOnly}
                aria-label={view.hoursLabel}
                aria-describedby={view.describedBy}
                aria-invalid={view.error ? 'true' : undefined}
                aria-required={view.behavior === 'aria' && props.required ? 'true' : undefined}
                aria-valuemin={0}
                aria-valuenow={view.minutes !== null ? view.hoursValue : undefined}
              />
              <span class="duration-field-unit" aria-hidden="true">{view.hoursUnit}</span>
              <input
                id={`${id}-minutes`}
                type="text"
                inputMode="numeric"
                role="spinbutton"
                class="duration-field-part"
                data-duration-part="minutes"
                autoComplete="off"
                placeholder="00"
                value={view.minutesPartText}
                disabled={disabled}
                readOnly={props.readOnly}
                aria-label={view.minutesLabel}
                aria-describedby={view.describedBy}
                aria-invalid={view.error ? 'true' : undefined}
                aria-required={view.behavior === 'aria' && props.required ? 'true' : undefined}
                aria-valuemin={0}
                aria-valuemax={59}
                aria-valuenow={view.minutes !== null ? view.minutesValue : undefined}
              />
              <span class="duration-field-unit" aria-hidden="true">{view.minutesUnit}</span>
            </div>
            {view.canClear && (
              <button type="button" class="duration-field-clear" data-duration-clear="" aria-label={view.clearLabel}>×</button>
            )}
            {!props.hideStepper && !props.readOnly && (
              <div class="number-input-stepper-wrapper">
                {stepButton('1', view.increaseLabel, 'M6 14l6-6 6 6', disabled)}
                {stepButton('-1', view.decreaseLabel, 'M6 10l6 6 6-6', disabled)}
              </div>
            )}
          </div>
        </div>
        <div class="duration-field-helper">
          {props.description && <p id={`${id}-description`} class="duration-field-description">{props.description}</p>}
          <p id={`${id}-error`} class="duration-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        </div>
        <p class="duration-field-status" role="status">{view.status}</p>
        <input type="hidden" class="duration-field-value" name={props.name} value={view.value} disabled={disabled} />
        <input type="hidden" class="duration-field-minutes-value" name={props.minutesName} value={view.minutesText} disabled={disabled} />
        <input type="text" class="duration-field-proxy" tabindex={-1} aria-hidden="true" value={view.value} disabled={disabled} required={view.behavior === 'native' && props.required && !props.readOnly} />
      </div>
    )
  }
}
