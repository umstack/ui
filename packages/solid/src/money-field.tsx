import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectMoneyField, MoneyFieldState, syncMoneyField } from '@umstack/core'
import type { I18nContextValue, InputVariant, LabelPlacement, MoneyFieldOptions, Radius, SemanticColor, Size } from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'
import '@umstack/core/css/number-input'
import '@umstack/core/css/money-field'

export type { MoneyFieldLabels } from '@umstack/core'

type FieldOptions = Omit<MoneyFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface MoneyFieldProps extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'color' | 'children' | 'role' | keyof FieldOptions> {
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
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: MoneyFieldProps, i18n: I18nContextValue): MoneyFieldOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  currency: props.currency,
  defaultCurrency: props.defaultCurrency,
  currencies: props.currencies,
  locale: props.locale ?? i18n.locale,
  i18n,
  min: props.min,
  max: props.max,
  step: props.step,
  allowNegative: props.allowNegative,
  labels: props.labels,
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

export function MoneyField(props: MoneyFieldProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'currency', 'defaultCurrency', 'currencies', 'locale', 'i18n', 'min', 'max', 'step', 'allowNegative',
    'labels', 'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior',
    'aria-label', 'aria-labelledby', 'aria-describedby', 'variant', 'color', 'size', 'radius', 'labelPlacement', 'hideStepper',
    'fullWidth', 'name', 'currencyName', 'placeholder', 'onValueChange', 'onCurrencyChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-money-field`
  const state = untrack(() => new MoneyFieldState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })
  // Compared by content, so typing does not rebuild the options of an open select.
  const currencies = createMemo(() => view().currencies, { equals: (a, b) => JSON.stringify(a) === JSON.stringify(b) })
  const inside = () => props.labelPlacement === 'inside'

  createEffect(view, current => { if (root) syncMoneyField(root, current) })
  onConnected(flushChanges => connectMoneyField(root!, state, {
    onValueChange: value => props.onValueChange?.(value),
    onCurrencyChange: currency => props.onCurrencyChange?.(currency),
    render: () => {
      setVersion(value => value + 1)
      flushChanges()
    },
  }))

  const FieldLabel = () => <label for={`${id}-input`} class="number-input-label">{props.label}</label>
  const Symbol = () => <span class="money-field-symbol" aria-hidden="true">{view().symbol}</span>
  const StepButton = (button: { step: '1' | '-1'; label: string; path: string }) => (
    <button type="button" class="number-input-stepper" data-money-step={button.step} aria-label={button.label} disabled={props.disabled}>
      <svg class="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d={button.path} />
      </svg>
    </button>
  )

  return (
    <div
      {...rest}
      ref={node => {
        root = node
        untrack(() => { if (typeof props.ref === 'function') props.ref(node) })
      }}
      class={['number-input-wrapper money-field', props.class]}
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
          <Show when={!currencies().length && view().symbolPosition === 'start'}><Symbol /></Show>
          <input
            type="text"
            inputmode="decimal"
            id={`${id}-input`}
            class="number-input money-field-input"
            autocomplete="off"
            value={view().text}
            placeholder={props.placeholder}
            disabled={props.disabled}
            readonly={props.readOnly}
            required={view().behavior === 'native' && props.required}
            aria-required={view().behavior === 'aria' && props.required ? 'true' : undefined}
            aria-label={view().inputLabel}
            aria-labelledby={props['aria-labelledby']}
            aria-describedby={view().describedBy}
            aria-invalid={view().error ? 'true' : undefined}
          />
          <Show when={!currencies().length && view().symbolPosition === 'end'}><Symbol /></Show>
          <Show when={currencies().length > 0}>
            <select class="money-field-select" aria-label={view().currencyLabel} value={view().currency} disabled={view().locked}>
              <For each={currencies()}>{option => <option value={option.value}>{option.text}</option>}</For>
            </select>
          </Show>
          <Show when={!props.hideStepper && !props.readOnly}>
            <div class="number-input-stepper-wrapper">
              <StepButton step="1" label={view().increaseLabel} path="M6 14l6-6 6 6" />
              <StepButton step="-1" label={view().decreaseLabel} path="M6 10l6 6 6-6" />
            </div>
          </Show>
        </div>
      </div>
      <div class="money-field-helper">
        <Show when={props.description}>
          <p id={`${id}-description`} class="money-field-description">{props.description}</p>
        </Show>
        <p id={`${id}-error`} class="money-field-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      </div>
      <Show when={!currencies().length}>
        <span id={`${id}-currency`} class="money-field-note">{view().currencyName}</span>
      </Show>
      <p class="money-field-note money-field-status" role="status">{view().status}</p>
      <input type="hidden" class="money-field-value" name={props.name} value={view().value} disabled={props.disabled} />
      <input type="hidden" class="money-field-currency-value" name={props.currencyName} value={view().currency} disabled={props.disabled} />
    </div>
  )
}
