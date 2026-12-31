import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectMoneyField, MoneyFieldState, syncMoneyField } from '@umstack/core'
import type { AccessibilityProps, InputVariant, LabelPlacement, MoneyFieldOptions, Radius, SemanticColor, Size } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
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
  className?: string
  ref?: Ref<HTMLDivElement>
}

function StepIcon({ path }: { path: string }) {
  return (
    <svg className="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

export function MoneyField({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'flat',
  color = 'default',
  size = 'md',
  radius,
  labelPlacement = 'outside',
  hideStepper = false,
  fullWidth = true,
  name,
  currencyName,
  placeholder,
  onValueChange,
  onCurrencyChange,
  className,
  ref,
  ...field
}: MoneyFieldProps) {
  'use no memo'
  const contextI18n = useI18n()
  const resolvedI18n = field.i18n ?? contextI18n
  const id = `um-mf-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const options: MoneyFieldOptions = {
    ...field,
    i18n: resolvedI18n,
    locale: field.locale ?? resolvedI18n.locale,
    ariaLabel,
    ariaLabelledby,
    ariaDescribedby,
  }
  const [state] = useState(() => new MoneyFieldState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbacksRef = useRef({ onValueChange, onCurrencyChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbacksRef.current = { onValueChange, onCurrencyChange }
    if (rootRef.current) syncMoneyField(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectMoneyField(rootRef.current, state, {
      onValueChange: value => callbacksRef.current.onValueChange?.(value),
      onCurrencyChange: currency => callbacksRef.current.onCurrencyChange?.(currency),
      render: () => setVersion(version => version + 1),
    })
  }, [state])

  const inside = labelPlacement === 'inside'
  const label = field.label && <label htmlFor={`${id}-input`} className="number-input-label">{field.label}</label>
  const symbol = !view.currencies.length && <span className="money-field-symbol" aria-hidden="true">{view.symbol}</span>

  // Inputs stay uncontrolled: `syncMoneyField` owns their live values, so typed text survives a render.
  return (
    <div
      ref={setRootRef}
      className={cls('number-input-wrapper', 'money-field', className)}
      data-variant={variant}
      data-color={color}
      data-size={size}
      data-radius={radius}
      data-label-placement={labelPlacement}
      data-full-width={fullWidth ? 'true' : undefined}
      data-disabled={field.disabled ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {!inside && label}
      <div className="number-input-field-wrapper">
        {inside && label}
        <div className="number-input-inner-wrapper">
          {view.symbolPosition === 'start' && symbol}
          <input
            key="input"
            type="text"
            inputMode="decimal"
            id={`${id}-input`}
            className="number-input money-field-input"
            autoComplete="off"
            defaultValue={view.text}
            placeholder={placeholder}
            disabled={field.disabled}
            readOnly={field.readOnly}
            required={view.behavior === 'native' && field.required}
            aria-required={(view.behavior === 'aria' && field.required) || undefined}
            aria-label={view.inputLabel}
            aria-labelledby={ariaLabelledby}
            aria-describedby={view.describedBy}
            aria-invalid={view.error ? 'true' : undefined}
          />
          {view.symbolPosition === 'end' && symbol}
          {view.currencies.length > 0 && (
            <select className="money-field-select" aria-label={view.currencyLabel} defaultValue={view.currency} disabled={view.locked}>
              {view.currencies.map(currency => <option key={currency.value} value={currency.value}>{currency.text}</option>)}
            </select>
          )}
          {!hideStepper && !field.readOnly && (
            <div className="number-input-stepper-wrapper">
              <button type="button" className="number-input-stepper" data-money-step="1" aria-label={view.increaseLabel} disabled={field.disabled}>
                <StepIcon path="M6 14l6-6 6 6" />
              </button>
              <button type="button" className="number-input-stepper" data-money-step="-1" aria-label={view.decreaseLabel} disabled={field.disabled}>
                <StepIcon path="M6 10l6 6 6-6" />
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="money-field-helper">
        {field.description && <p id={`${id}-description`} className="money-field-description">{field.description}</p>}
        <p id={`${id}-error`} className="money-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      </div>
      {!view.currencies.length && <span id={`${id}-currency`} className="money-field-note">{view.currencyName}</span>}
      <p className="money-field-note money-field-status" role="status">{view.status}</p>
      <input type="hidden" className="money-field-value" name={name} value={view.value} disabled={field.disabled} />
      <input type="hidden" className="money-field-currency-value" name={currencyName} value={view.currency} disabled={field.disabled} />
    </div>
  )
}
