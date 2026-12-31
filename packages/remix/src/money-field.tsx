import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectMoneyField, MoneyFieldState, syncMoneyField } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, InputVariant, LabelPlacement, MoneyFieldOptions, Radius, SemanticColor, Size } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/number-input'
import '@umstack/core/css/money-field'

export type { MoneyFieldLabels } from '@umstack/core'

export interface MoneyFieldProps
  extends AccessibilityProps, Omit<MoneyFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  labelPlacement?: LabelPlacement
  hideStepper?: boolean
  fullWidth?: boolean
  /** Form field that receives the amount, such as `1234.50`. */
  name?: string
  /** Form field that receives the currency code. */
  currencyName?: string
  placeholder?: string
  /** Receives an exact decimal string, or an empty string while there is no readable amount. */
  onValueChange?: (value: string) => void
  onCurrencyChange?: (currency: string) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: MoneyFieldProps, contextI18n: I18nContextValue): MoneyFieldOptions => {
  const i18n = props.i18n ?? contextI18n
  return {
    ...props,
    i18n,
    locale: props.locale ?? i18n.locale,
    ariaLabel: props['aria-label'],
    ariaLabelledby: props['aria-labelledby'],
    ariaDescribedby: props['aria-describedby'],
  }
}

function stepButton(step: '1' | '-1', label: string, path: string, disabled: boolean | undefined) {
  return (
    <button type="button" class="number-input-stepper" data-money-step={step} aria-label={label} disabled={disabled}>
      <svg class="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d={path} />
      </svg>
    </button>
  )
}

export function MoneyField(handle: Handle<MoneyFieldProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-money-field`
  const state = new MoneyFieldState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectMoneyField(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      onCurrencyChange: currency => handle.props.onCurrencyChange?.(currency),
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
    handle.queueTask(() => { if (root) syncMoneyField(root, view) })
    const inside = labelPlacement === 'inside'
    const selectable = view.currencies.length > 0
    const label = props.label ? <label for={`${id}-input`} class="number-input-label">{props.label}</label> : null
    const symbol = <span class="money-field-symbol" aria-hidden="true">{view.symbol}</span>
    return (
      <div class={cls('number-input-wrapper', 'money-field', props.class)}
        data-variant={variant} data-color={color} data-size={size} data-radius={radius} data-label-placement={labelPlacement}
        data-full-width={fullWidth ? 'true' : undefined} data-disabled={disabled ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined} data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}>
        {!inside && label}
        <div class="number-input-field-wrapper">
          {inside && label}
          <div class="number-input-inner-wrapper">
            {!selectable && view.symbolPosition === 'start' && symbol}
            <input key="input" type="text" inputMode="decimal" id={`${id}-input`} class="number-input money-field-input" autoComplete="off"
              value={view.text} placeholder={props.placeholder} disabled={disabled} readOnly={props.readOnly}
              required={view.behavior === 'native' && props.required}
              aria-required={view.behavior === 'aria' && props.required ? 'true' : undefined}
              aria-label={view.inputLabel} aria-labelledby={props['aria-labelledby']} aria-describedby={view.describedBy}
              aria-invalid={view.error ? 'true' : undefined} />
            {!selectable && view.symbolPosition === 'end' && symbol}
            {selectable && (
              <select class="money-field-select" aria-label={view.currencyLabel} value={view.currency} disabled={view.locked}>
                {view.currencies.map(option => <option key={option.value} value={option.value}>{option.text}</option>)}
              </select>
            )}
            {!props.hideStepper && !props.readOnly && (
              <div class="number-input-stepper-wrapper">
                {stepButton('1', view.increaseLabel, 'M6 14l6-6 6 6', disabled)}
                {stepButton('-1', view.decreaseLabel, 'M6 10l6 6 6-6', disabled)}
              </div>
            )}
          </div>
        </div>
        <div class="money-field-helper">
          {props.description && <p id={`${id}-description`} class="money-field-description">{props.description}</p>}
          <p id={`${id}-error`} class="money-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        </div>
        {!selectable && <span id={`${id}-currency`} class="money-field-note">{view.currencyName}</span>}
        <p class="money-field-note money-field-status" role="status">{view.status}</p>
        <input type="hidden" class="money-field-value" name={props.name} value={view.value} disabled={disabled} />
        <input type="hidden" class="money-field-currency-value" name={props.currencyName} value={view.currency} disabled={disabled} />
      </div>
    )
  }
}
