import { LiveStatus } from './live-status.js'
import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import {
  compareDecimals,
  currencyDigits,
  currencyDisplay,
  formatMoney,
  isDecimal,
  normalizeMoney,
  parseMoney,
  splitMoney,
  stepMoney,
} from './money.js'
import type { ParsedMoney } from './money.js'
import type { I18nContextValue } from './i18n/context.js'
import type { ValidationBehavior } from './types.js'

/** Every string the component adds. Replace them to translate the control. */
export interface MoneyFieldLabels {
  /** Name of the field when the application supplies none. */
  field: string
  currency: string
  increase: string
  decrease: string
  required: string
  /** `{example}` is an amount in the field's own format. */
  invalid: string
  /** `{digits}` is the number of decimal places, and `{currency}` the currency code. */
  decimals: string
  /** Used instead of `decimals` for currencies without decimal places. */
  whole: string
  /** `{currencies}` lists the accepted currency codes. */
  otherCurrency: string
  negative: string
  /** `{min}` is the formatted limit. */
  min: string
  /** `{max}` is the formatted limit. */
  max: string
}

export interface MoneyFieldOptions {
  /** Exact decimal string with a dot, such as `1234.50`, or an empty string. */
  value?: string
  defaultValue?: string
  /** ISO 4217 code. */
  currency?: string
  defaultCurrency?: string
  /** Currencies to choose from. With fewer than two, the currency is fixed. */
  currencies?: readonly string[]
  /** Language of separators, symbols, and digits. Defaults to the reader's. */
  locale?: string
  /** Limits and step are decimal strings in the current currency. */
  min?: string
  max?: string
  step?: string
  /** Accepts amounts below zero. A negative `min` does too. */
  allowNegative?: boolean
  labels?: Partial<MoneyFieldLabels>
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  label?: string
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  description?: string
  errorMessage?: string
  validationBehavior?: ValidationBehavior
  i18n?: I18nContextValue
}

/** What an edit changed. The owner is told about both at once when pasted text names another currency. */
export interface MoneyFieldChange {
  value?: string
  currency?: string
}

export interface MoneyFieldCurrencyOption {
  value: string
  text: string
}

/** Everything an adapter renders. DOM properties are applied by `syncMoneyField`. */
export interface MoneyFieldView {
  /** Text field content: the user's own text while editing, otherwise the formatted amount. */
  text: string
  /** Submitted value: a canonical decimal string, or empty when there is no readable amount. */
  value: string
  currency: string
  symbol: string
  symbolPosition: 'start' | 'end'
  /** Read after the field name when the currency is fixed. */
  currencyName: string
  /** Empty when the currency is fixed. */
  currencies: MoneyFieldCurrencyOption[]
  inputLabel: string | undefined
  currencyLabel: string
  increaseLabel: string
  decreaseLabel: string
  describedBy: string | undefined
  error: string
  /** Message for `setCustomValidity`. Empty when the field is valid or validation is ARIA-only. */
  customValidity: string
  behavior: ValidationBehavior
  /** A native select has no read-only state, so it is disabled for read-only fields too. */
  locked: boolean
  /** Polite announcement of a change made without typing. */
  status: string
}

const defaultLabels: MoneyFieldLabels = {
  field: 'Amount',
  currency: 'Currency',
  increase: 'Increase amount',
  decrease: 'Decrease amount',
  required: 'Enter an amount.',
  invalid: 'Enter an amount such as {example}.',
  decimals: 'Enter no more than {digits} decimal places for {currency}.',
  whole: 'Enter a whole amount for {currency}.',
  otherCurrency: 'Enter an amount in {currencies}.',
  negative: 'Enter an amount of zero or more.',
  min: 'Enter {min} or more.',
  max: 'Enter {max} or less.',
}

const fallbackCurrency = 'USD'
const currencyCode = (value: string | undefined) => value?.trim().toUpperCase() || undefined

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder)
}

/** Amount, currency, typed draft, and validation shared by every adapter. */
export class MoneyFieldState {
  /** True while the owning form has `novalidate`. */
  noValidate = false
  private options: MoneyFieldOptions
  private readonly id: string
  private internalValue: string
  private internalCurrency: string | undefined
  private lastRawValue: string
  private draft: string | undefined
  private requested: string | undefined
  private announcing: { value: string; currency: string } | undefined
  private touched = false
  /** A held arrow key changes the amount many times a second. */
  readonly live = new LiveStatus()

  constructor(id: string, options: MoneyFieldOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = options.defaultValue ?? ''
    this.internalCurrency = options.defaultCurrency
    this.lastRawValue = this.rawValue
  }

  private get rawValue() { return this.options.value ?? this.internalValue }
  private get locked() { return !!(this.options.disabled || this.options.readOnly) }
  private get resolvedLocale(): string | undefined { return this.options.locale ?? this.options.i18n?.locale }
  private get labels(): MoneyFieldLabels {
    const { i18n, labels } = this.options
    if (!i18n) return { ...defaultLabels, ...labels }
    return {
      field: labels?.field ?? i18n.t('moneyField.field', defaultLabels.field),
      currency: labels?.currency ?? i18n.t('moneyField.currency', defaultLabels.currency),
      increase: labels?.increase ?? i18n.t('moneyField.increase', defaultLabels.increase),
      decrease: labels?.decrease ?? i18n.t('moneyField.decrease', defaultLabels.decrease),
      required: labels?.required ?? i18n.t('moneyField.required', defaultLabels.required),
      invalid: labels?.invalid ?? i18n.t('moneyField.invalid', defaultLabels.invalid),
      decimals: labels?.decimals ?? i18n.t('moneyField.decimals', defaultLabels.decimals),
      whole: labels?.whole ?? i18n.t('moneyField.whole', defaultLabels.whole),
      otherCurrency: labels?.otherCurrency ?? i18n.t('moneyField.otherCurrency', defaultLabels.otherCurrency),
      negative: labels?.negative ?? i18n.t('moneyField.negative', defaultLabels.negative),
      min: labels?.min ?? i18n.t('moneyField.min', defaultLabels.min),
      max: labels?.max ?? i18n.t('moneyField.max', defaultLabels.max),
    }
  }

  get currency(): string {
    return currencyCode(this.options.currency) ?? currencyCode(this.internalCurrency)
      ?? currencyCode(this.options.currencies?.[0]) ?? fallbackCurrency
  }

  /** Offered codes without repeats. The current one is always among them, so the select can show it. */
  private currencySet(): Set<string> {
    const current = this.currency
    const set = new Set<string>()
    const raw = this.options.currencies
    if (raw) {
      let hasCurrent = false
      for (const item of raw) {
        const code = currencyCode(item)
        if (code === undefined) continue
        if (code === current) hasCurrent = true
        set.add(code)
      }
      if (hasCurrent) return set
    }
    const ordered = new Set<string>([current])
    for (const code of set) ordered.add(code)
    return ordered
  }

  private get currencies(): string[] { return [...this.currencySet()] }

  /** Canonical owner value, or `undefined` when the owner supplied something the currency cannot hold. */
  private get accepted(): string | undefined {
    return this.rawValue.trim() ? normalizeMoney(this.rawValue, this.currency) : ''
  }

  private get text(): string { return this.draft ?? this.display(this.rawValue) }

  /** What the field currently says. Owner values are never re-read from their formatted text. */
  private get current(): ParsedMoney {
    if (this.draft !== undefined) {
      const reading = this.read(this.draft)
      // The text names an offered currency that the owner has not accepted.
      return reading.kind === 'amount' && reading.currency !== this.currency ? { kind: 'currency' } : reading
    }
    const accepted = this.accepted
    if (accepted === '') return { kind: 'empty' }
    if (accepted !== undefined) return { kind: 'amount', value: accepted, currency: this.currency }
    return isDecimal(this.rawValue) ? { kind: 'decimals', currency: this.currency } : { kind: 'invalid' }
  }

  get value(): string {
    const { kind } = this.current
    return kind === 'amount' ? this.accepted ?? '' : ''
  }

  sync(options: MoneyFieldOptions): void {
    this.options = options
    if (this.rawValue !== this.lastRawValue) {
      this.lastRawValue = this.rawValue
      const accepted = this.accepted
      // An owner accepting the typed amount must not rewrite the text under the caret.
      const answersEdit = accepted !== undefined && accepted === this.requested
      if (this.draft !== undefined && !answersEdit && this.valueOf(this.current) !== accepted) this.draft = undefined
      if (answersEdit) this.requested = undefined
    }
    this.settleStatus()
  }

  /** Replaces the uncontrolled value from code. */
  setValue(value: string): void {
    this.internalValue = value
    this.lastRawValue = this.rawValue
    this.draft = this.requested = undefined
  }

  /** Replaces the uncontrolled currency from code and keeps the amount. */
  setCurrency(currency: string): void { this.internalCurrency = currency }

  /** Records typed or pasted text. An unreadable text reports an empty value, never the previous amount. */
  input(text: string): MoneyFieldChange {
    if (this.locked) return {}
    this.draft = text
    this.announcing = undefined
    const next = this.read(text)
    const currency = next.kind === 'amount' ? next.currency : this.currency
    const switched = currency !== this.currency
    const change = this.request(this.valueOf(next), currency)
    if (switched) this.announcing = { value: this.valueOf(next), currency }
    return change
  }

  /** Changes the currency and keeps the amount. Decimal places that do not fit are reported, not rounded. */
  selectCurrency(currency: string): MoneyFieldChange {
    const next = currencyCode(currency)
    if (this.locked || !next || next === this.currency || !this.currencySet().has(next)) return {}
    this.commit()
    // An amount that does not suit the new currency is explained at once; an empty field is not blamed yet.
    if (this.text.trim()) this.touched = true
    let text = this.draft
    let exact: string | undefined = this.rawValue
    if (text !== undefined) {
      // The choice replaces a currency named in unfinished text.
      const parts = splitMoney(text)
      if (parts) text = `${parts.negative ? '-' : ''}${parts.number}`
      const reading = parseMoney(text, { currency: next, locale: this.resolvedLocale })
      exact = reading.kind === 'empty' || reading.kind === 'amount' ? this.valueOf(reading) : undefined
    } else {
      exact = exact.trim() ? normalizeMoney(exact, next) : ''
      text = this.text
    }
    this.draft = exact === undefined ? text : undefined
    const change = this.request(exact ?? '', next)
    this.announcing = { value: exact ?? '', currency: next }
    return change
  }

  /** Adds or subtracts one step. Unreadable text is left for the user to correct. */
  step(direction: 1 | -1): MoneyFieldChange {
    const current = this.current
    if (this.locked || (current.kind !== 'amount' && current.kind !== 'empty')) return {}
    const { currency } = this
    const { step, max } = this.options
    const next = stepMoney(this.valueOf(current), direction, currency, { step, max, min: this.min })
    this.draft = undefined
    this.announcing = { value: next, currency }
    return this.request(next, currency)
  }

  /** Finishes a text edit: a readable draft is formatted and an unreadable one stays as typed. */
  commit(): void {
    if (this.draft === undefined) return
    const { kind } = this.current
    if (kind === 'amount' || kind === 'empty') this.draft = undefined
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.internalValue = this.options.defaultValue ?? ''
    this.internalCurrency = this.options.defaultCurrency
    this.lastRawValue = this.rawValue
    this.draft = this.requested = this.announcing = undefined
    this.touched = false
    this.live.say('')
  }

  get view(): MoneyFieldView {
    const { errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required } = this.options
    const locale = this.resolvedLocale
    const { labels, currency, currencies, current } = this
    const display = currencyDisplay(currency, locale)
    const selectable = currencies.length > 1
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const problem = this.locked ? '' : this.problem(current, labels)
    const validation = problem || (required && !this.locked && current.kind === 'empty' ? labels.required : '')
    const error = errorMessage || (this.touched || behavior === 'aria' ? validation : '')
    const fieldName = ariaLabel || label
    // Several money fields on a page would otherwise all have a select called "Currency".
    const part = (name: string) => fieldName ? `${fieldName}: ${name}` : name
    return {
      text: this.text,
      value: this.value,
      currency,
      symbol: display.symbol,
      symbolPosition: display.position,
      currencyName: display.name,
      currencies: selectable ? currencies.map(value => ({ value, text: this.optionText(value) })) : [],
      inputLabel: ariaLabelledby || (label && !ariaLabel) ? undefined : fieldName || labels.field,
      currencyLabel: part(labels.currency),
      increaseLabel: part(labels.increase),
      decreaseLabel: part(labels.decrease),
      describedBy: mergeAriaIds(
        ariaDescribedby,
        selectable ? undefined : `${this.id}-currency`,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      customValidity: behavior === 'native' ? problem : '',
      behavior,
      locked: this.locked,
      status: this.live.current,
    }
  }

  /** The stricter of `min` and zero, unless negative amounts are allowed. */
  private get min(): string | undefined {
    const { min, allowNegative } = this.options
    if (allowNegative || compareDecimals(min, '0') !== undefined) return min
    return '0'
  }

  private read(text: string): ParsedMoney {
    return parseMoney(text, { currency: this.currency, currencies: this.currencies, locale: this.resolvedLocale })
  }

  private valueOf(reading: ParsedMoney): string { return reading.kind === 'amount' ? reading.value : '' }

  /** The bare number: the symbol stands beside the field, where the caret cannot damage it. */
  private display(value: string): string {
    return isDecimal(value) ? formatMoney(value, this.currency, this.resolvedLocale, 'number') : value
  }

  private optionText(currency: string): string {
    const { narrowSymbol } = currencyDisplay(currency, this.resolvedLocale)
    return narrowSymbol === currency ? currency : `${currency} ${narrowSymbol}`
  }

  private request(value: string, currency: string): MoneyFieldChange {
    const change: MoneyFieldChange = {}
    const { accepted } = this
    if (currency !== this.currency) {
      if (this.options.currency === undefined) this.internalCurrency = currency
      change.currency = currency
    }
    if (value === accepted) {
      this.requested = undefined
      return change
    }
    change.value = value
    if (this.options.value === undefined) {
      this.internalValue = value
      this.lastRawValue = value
    } else this.requested = value
    return change
  }

  private problem(reading: ParsedMoney, labels: MoneyFieldLabels): string {
    const { max } = this.options
    const locale = this.resolvedLocale
    const { currency, min } = this
    const show = (value: string) => formatMoney(value, currency, locale)
    if (reading.kind === 'currency') return fill(labels.otherCurrency, { currencies: this.currencies.join(', ') })
    if (reading.kind === 'invalid') return fill(labels.invalid, { example: this.display('1234.5') })
    if (reading.kind === 'decimals') {
      const digits = currencyDigits(reading.currency)
      return fill(digits ? labels.decimals : labels.whole, { digits: String(digits), currency: reading.currency })
    }
    if (reading.kind === 'empty') return ''
    if (compareDecimals(reading.value, min) === -1) {
      return this.options.min === undefined ? labels.negative : fill(labels.min, { min: show(min!) })
    }
    return compareDecimals(reading.value, max) === 1 ? fill(labels.max, { max: show(max!) }) : ''
  }

  /** Announces a change once a controlled owner has accepted it. */
  private settleStatus() {
    const { announcing, currency } = this
    if (!announcing || announcing.currency !== currency || announcing.value !== this.accepted) return
    this.live.say(announcing.value
      ? formatMoney(announcing.value, currency, this.resolvedLocale, 'name')
      : currencyDisplay(currency, this.resolvedLocale).name)
    this.announcing = undefined
  }
}

/** Applies live control values and validity after a render. Attributes alone do not update an edited input. */
export function syncMoneyField(root: HTMLElement, view: MoneyFieldView): void {
  const set = (name: string, value: string) => {
    const control = root.querySelector<HTMLInputElement | HTMLSelectElement>(`.money-field-${name}`)
    if (control && control.value !== value) control.value = value
    return control
  }
  set('value', view.value)
  set('currency-value', view.currency)
  set('select', view.currency)
  set('input', view.text)?.setCustomValidity(view.customValidity)
}

export interface MoneyFieldBinding {
  /** Reports a requested amount. Native form values are already up to date. */
  onValueChange(value: string): void
  /** Reports a requested currency, before the amount that goes with it. */
  onCurrencyChange(currency: string): void
  /** Renders `state.view` again. */
  render(): void
}

/** Connects the native controls rendered inside `root` to the shared state. Returns the cleanup. */
export function connectMoneyField(root: HTMLElement, state: MoneyFieldState, binding: MoneyFieldBinding): () => void {
  const events = new AbortController()
  const { signal } = events
  const update = (change: MoneyFieldChange = {}) => {
    syncMoneyField(root, state.view)
    if (change.currency !== undefined) binding.onCurrencyChange(change.currency)
    if (change.value !== undefined) binding.onValueChange(change.value)
    binding.render()
  }
  state.live.release = () => update()
  const isInput = (target: EventTarget | null): target is HTMLInputElement =>
    target instanceof HTMLInputElement && target.classList.contains('money-field-input')

  root.addEventListener('input', event => {
    if (isInput(event.target)) update(state.input(event.target.value))
  }, { signal })
  root.addEventListener('change', event => {
    if (isInput(event.target)) {
      state.commit()
      state.showValidation()
      update()
    } else if (event.target instanceof HTMLSelectElement) {
      update(state.selectCurrency(event.target.value))
    }
  }, { signal })
  root.addEventListener('keydown', event => {
    if (!isInput(event.target) || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    update(state.step(event.key === 'ArrowUp' ? 1 : -1))
  }, { signal })
  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-money-step]') : null
    // Focus stays on the button: moving it to the field would open a phone's keyboard on every press.
    if (button && root.contains(button)) update(state.step(button.dataset.moneyStep === '1' ? 1 : -1))
  }, { signal })

  connectFieldLifecycle(root, signal, {
    leave: () => {
      state.commit()
      state.showValidation()
      update()
    },
    invalid: () => {
      state.showValidation()
      update()
    },
    reset: () => {
      state.reset()
      update()
    },
    noValidateChange: noValidate => {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      update()
    },
  })

  return () => {
    events.abort()
    state.live.clear()
  }
}
