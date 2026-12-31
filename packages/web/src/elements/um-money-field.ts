import '@umstack/core/css/number-input'
import '@umstack/core/css/money-field'
import { accessibilityAttributes, connectMoneyField, createSvgIcon, MoneyFieldState, syncMoneyField } from '@umstack/core'
import type { MoneyFieldLabels, MoneyFieldOptions, MoneyFieldView, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { MoneyFieldLabels }

function element<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

function stepButton(step: '1' | '-1', path: string) {
  const button = element('button', 'number-input-stepper')
  button.type = 'button'
  button.dataset.moneyStep = step
  button.append(createSvgIcon({
    className: 'number-input-stepper-icon',
    viewBox: '0 0 24 24',
    strokeWidth: '2.25',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    children: [{ tag: 'path', attrs: { d: path } }],
  }))
  return button
}

/** Form field for an exact amount. Emits `um-value-change` with `{ value }` and `um-currency-change` with `{ currency }`. */
export class UmMoneyField extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'currency', 'default-currency', 'currencies', 'locale', 'min', 'max', 'step',
    'allow-negative', 'name', 'currency-name', 'placeholder', 'label', 'description', 'error-message', 'required', 'disabled', 'readonly',
    'variant', 'color', 'size', 'radius', 'label-placement', 'hide-stepper', 'full-width', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-money-field-${++UmMoneyField._counter}`
  private _state: MoneyFieldState | undefined
  private _initialValue = ''
  private _initialCurrency: string | undefined
  private _disconnect: (() => void) | undefined
  private _stopI18n: (() => void) | undefined
  private _labelOverrides: Partial<MoneyFieldLabels> | undefined

  private readonly _root = element('div', 'number-input-wrapper money-field')
  private readonly _label = element('label', 'number-input-label')
  private readonly _field = element('div', 'number-input-field-wrapper')
  private readonly _inner = element('div', 'number-input-inner-wrapper')
  private readonly _input = element('input', 'number-input money-field-input')
  private readonly _symbol = element('span', 'money-field-symbol')
  private readonly _select = element('select', 'money-field-select')
  private readonly _steppers = element('div', 'number-input-stepper-wrapper')
  private readonly _increase = stepButton('1', 'M6 14l6-6 6 6')
  private readonly _decrease = stepButton('-1', 'M6 10l6 6 6-6')
  private readonly _helper = element('div', 'money-field-helper')
  private readonly _help = element('p', 'money-field-description')
  private readonly _error = element('p', 'money-field-error')
  private readonly _currencyNote = element('span', 'money-field-note')
  private readonly _status = element('p', 'money-field-note money-field-status')
  private readonly _hiddenValue = element('input', 'money-field-value')
  private readonly _hiddenCurrency = element('input', 'money-field-currency-value')

  connectedCallback() {
    if (!this._state) {
      this._initialValue = this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
      this._initialCurrency = this.getAttribute('currency') ?? this.getAttribute('default-currency') ?? undefined
      this._state = new MoneyFieldState(this._baseId, this._options())
      this._build()
    }
    this._disconnect?.()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
    this._render()
    this._disconnect = connectMoneyField(this._root, this._state, {
      onValueChange: value => this._emit('um-value-change', { value }),
      onCurrencyChange: currency => this._emit('um-currency-change', { currency }),
      render: () => this._render(),
    })
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._disconnect?.()
    this._disconnect = undefined
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (!this._state || previous === next) return
    if (name === 'value') this._state.setValue(next ?? '')
    if (name === 'currency' && next) this._state.setCurrency(next)
    this._render()
  }

  /** Exact decimal string such as `1234.50`, or an empty string when there is no readable amount. */
  get value(): string {
    return this._state?.value ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
  }
  set value(value: string) {
    // User edits leave the attribute alone, so assigning its old text again must still take effect.
    this._state?.setValue(value)
    this.setAttribute('value', value)
    this._render()
  }

  get currency(): string {
    return this._state?.currency ?? this.getAttribute('currency') ?? this.getAttribute('default-currency') ?? ''
  }
  set currency(currency: string) {
    this._state?.setCurrency(currency)
    this.setAttribute('currency', currency)
    this._render()
  }

  /** Translated strings for the parts the component names itself. */
  get labels(): Partial<MoneyFieldLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<MoneyFieldLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  checkValidity() { return this._input.checkValidity() }
  reportValidity() { return this._input.reportValidity() }
  override focus(options?: FocusOptions) { this._input.focus(options) }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): MoneyFieldOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    const i18n = getElementI18n(this)
    return {
      defaultValue: text('default-value') ?? this._initialValue,
      defaultCurrency: text('default-currency') ?? this._initialCurrency,
      currencies: text('currencies')?.split(/[\s,]+/).filter(Boolean),
      locale: text('locale') || i18n.locale,
      i18n,
      min: text('min'),
      max: text('max'),
      step: text('step'),
      allowNegative: this.hasAttribute('allow-negative'),
      labels: this._labelOverrides,
      required: this.hasAttribute('required'),
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      label: text('label'),
      ariaLabel: text('aria-label'),
      ariaLabelledby: text('aria-labelledby'),
      ariaDescribedby: text('aria-describedby'),
      description: text('description'),
      errorMessage: text('error-message'),
      validationBehavior: text('validation-behavior') as ValidationBehavior | undefined,
    }
  }

  private _build() {
    const { _baseId: baseId, _input: input } = this
    this._label.htmlFor = input.id = `${baseId}-input`
    input.type = 'text'
    input.inputMode = 'decimal'
    input.autocomplete = 'off'
    this._symbol.setAttribute('aria-hidden', 'true')
    this._steppers.append(this._increase, this._decrease)
    this._help.id = `${baseId}-description`
    this._error.id = `${baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._helper.append(this._help, this._error)
    this._currencyNote.id = `${baseId}-currency`
    this._status.setAttribute('role', 'status')
    this._hiddenValue.type = this._hiddenCurrency.type = 'hidden'
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const { _root: root, _input: input } = this
    const disabled = !!options.disabled
    const labelPlacement = this.getAttribute('label-placement') || 'outside'
    setData(root, 'variant', this.getAttribute('variant') || 'flat')
    setData(root, 'color', this.getAttribute('color') || 'default')
    setData(root, 'size', this.getAttribute('size') || 'md')
    setData(root, 'radius', this.getAttribute('radius'))
    setData(root, 'labelPlacement', labelPlacement)
    setData(root, 'fullWidth', this.getAttribute('full-width') !== 'false' ? 'true' : null)
    setData(root, 'disabled', disabled ? 'true' : null)
    setData(root, 'required', options.required ? 'true' : null)
    setData(root, 'invalid', view.error ? 'true' : null)

    if (this._label.textContent !== (options.label ?? '')) this._label.textContent = options.label ?? ''
    const inside = labelPlacement === 'inside'
    const fixed = !view.currencies.length
    const steppers = !this.hasAttribute('hide-stepper') && !options.readOnly
    this._arrange(this._inner, [
      fixed && view.symbolPosition === 'start' && this._symbol, input, fixed && view.symbolPosition === 'end' && this._symbol,
      !fixed && this._select, steppers && this._steppers,
    ])
    this._arrange(this._field, [inside && !!options.label && this._label, this._inner])
    this._arrange(root, [
      !inside && !!options.label && this._label, this._field, this._helper, fixed && this._currencyNote,
      this._status, this._hiddenValue, this._hiddenCurrency,
    ])

    setAttr(input, 'placeholder', this.getAttribute('placeholder'))
    input.disabled = disabled
    input.readOnly = !!options.readOnly
    input.required = view.behavior === 'native' && !!options.required
    setAttr(input, 'aria-required', view.behavior === 'aria' && options.required ? 'true' : null)
    setAttr(input, 'aria-label', view.inputLabel ?? null)
    setAttr(input, 'aria-labelledby', options.ariaLabelledby ?? null)
    setAttr(input, 'aria-describedby', view.describedBy ?? null)
    setAttr(input, 'aria-invalid', view.error ? 'true' : null)

    this._renderCurrency(view)
    setAttr(this._increase, 'aria-label', view.increaseLabel)
    setAttr(this._decrease, 'aria-label', view.decreaseLabel)
    this._increase.disabled = this._decrease.disabled = disabled

    this._fill(this._help, options.description)
    this._fill(this._error, view.error)
    // Rewriting identical text could make a screen reader repeat it.
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    setAttr(this._hiddenValue, 'name', this.getAttribute('name'))
    setAttr(this._hiddenCurrency, 'name', this.getAttribute('currency-name'))
    this._hiddenValue.disabled = this._hiddenCurrency.disabled = disabled
    syncMoneyField(root, view)
  }

  private _renderCurrency(view: MoneyFieldView) {
    const select = this._select
    if (this._symbol.textContent !== view.symbol) this._symbol.textContent = view.symbol
    if (this._currencyNote.textContent !== view.currencyName) this._currencyNote.textContent = view.currencyName
    setAttr(select, 'aria-label', view.currencyLabel)
    select.disabled = view.locked
    // Rebuilding the options would close an open list.
    const options = select.options
    if (options.length !== view.currencies.length || view.currencies.some((item, index) => options[index]!.text !== item.text)) {
      select.replaceChildren(...view.currencies.map(item => new Option(item.text, item.value)))
    }
  }

  /** Makes `nodes` the children of `parent`, moving only what is out of place so the focused field keeps its focus. */
  private _arrange(parent: HTMLElement, nodes: (HTMLElement | false)[]) {
    const wanted = nodes.filter(node => node !== false)
    const keep = new Set<Element>(wanted)
    for (const child of [...parent.children]) if (!keep.has(child)) child.remove()
    wanted.forEach((node, index) => {
      if (parent.children[index] !== node) parent.insertBefore(node, parent.children[index] ?? null)
    })
  }

  private _fill(node: HTMLElement, text = '') {
    if (node.textContent !== text) node.textContent = text
    node.hidden = !text
  }
}
