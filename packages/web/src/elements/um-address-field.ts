import '@umstack/core/css/address-field'
import { accessibilityAttributes, AddressFieldState, connectAddressField, syncAddressField } from '@umstack/core'
import type { AddressFieldLabels, AddressFieldOptions, AddressValue, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { AddressFieldLabels, AddressValue }

function el<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

function parseJson<T>(raw: string | null): T | undefined {
  if (!raw?.trim()) return undefined
  try {
    return JSON.parse(raw) as T
  } catch {
    return undefined
  }
}

/** Structured postal address field (region, city, street, building, postcode) with standard autocomplete tokens. */
export class UmAddressField extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'name', 'autocomplete-section', 'postcode-pattern',
    'label', 'description', 'error-message', 'required', 'disabled', 'readonly', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-address-field-${++UmAddressField._counter}`
  private _state: AddressFieldState | undefined
  private _disconnect: (() => void) | undefined
  /** The value from before the element entered the page. A reset returns to it unless there is a default. */
  private _initial: Readonly<Partial<AddressValue>> | undefined
  private _defaultProp: Partial<AddressValue> | undefined
  private _labelOverrides: Partial<AddressFieldLabels> | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('fieldset', 'address-field')
  private readonly _legend = el('legend', 'address-field-label')
  private readonly _desc = el('p', 'address-field-description')
  private readonly _grid = el('div', 'address-field-grid')
  private readonly _error = el('p', 'address-field-error')

  connectedCallback() {
    if (!this._state) {
      this._initial ??= parseJson<Partial<AddressValue>>(this.getAttribute('value'))
      this._state = new AddressFieldState(this._baseId, this._options())
      if (this._initial) this._state.setValue(this._initial)
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectAddressField(this._root, this._state, {
      onValueChange: value => this._emit('um-value-change', { value }),
      render: () => this._render(),
    })
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._disconnect?.()
    this._disconnect = undefined
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (!this._state || previous === next) return
    if (name === 'value') this._state.setValue(parseJson<Partial<AddressValue>>(next) ?? {})
    this._render()
  }

  get value(): AddressValue {
    return this._state?.value ?? { region: '', city: '', street: '', building: '', postcode: '', ...this._initial ?? parseJson<Partial<AddressValue>>(this.getAttribute('value')) }
  }
  set value(val: Partial<AddressValue>) {
    if (this._state) this._state.setValue(val)
    else this._initial = val
    this._render()
  }

  get defaultValue(): Partial<AddressValue> | undefined {
    return this._defaultProp ?? parseJson<Partial<AddressValue>>(this.getAttribute('default-value'))
  }
  set defaultValue(val: Partial<AddressValue> | undefined) {
    this._defaultProp = val
    this._render()
  }

  get labels(): Partial<AddressFieldLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<AddressFieldLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): AddressFieldOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      defaultValue: this.defaultValue ?? this._initial,
      name: text('name'),
      autocompleteSection: text('autocomplete-section'),
      postcodePattern: text('postcode-pattern'),
      labels: this._labelOverrides,
      i18n: getElementI18n(this),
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
    this._legend.id = `${this._baseId}-label`
    this._desc.id = `${this._baseId}-description`
    this._error.id = `${this._baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    for (const key of ['region', 'city', 'street', 'building', 'postcode'] as const) {
      const wrap = el('div', 'address-field-part')
      const lbl = el('label', 'address-field-part-label')
      const inp = el('input', 'address-field-input')
      inp.type = 'text'
      inp.dataset.addressPart = key
      wrap.append(lbl, inp)
      this._grid.append(wrap)
    }
    this._root.append(this._legend, this._desc, this._grid, this._error)
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const disabled = !!options.disabled

    setData(this._root, 'disabled', disabled ? 'true' : null)
    setData(this._root, 'readonly', options.readOnly ? 'true' : null)
    setData(this._root, 'required', options.required ? 'true' : null)
    setData(this._root, 'invalid', view.error ? 'true' : null)
    setAttr(this._root, 'aria-label', view.groupLabel ?? null)
    setAttr(this._root, 'aria-labelledby', view.groupLabelledby ?? null)
    setAttr(this._root, 'aria-describedby', view.describedBy ?? null)

    this._legend.textContent = options.label ?? ''
    this._legend.hidden = !options.label
    this._desc.textContent = options.description ?? ''
    this._desc.hidden = !options.description

    view.parts.forEach((part, idx) => {
      const wrap = this._grid.children[idx] as HTMLElement
      const lbl = wrap.querySelector<HTMLLabelElement>('.address-field-part-label')!
      const inp = wrap.querySelector<HTMLInputElement>('.address-field-input')!
      lbl.htmlFor = inp.id = part.id
      lbl.textContent = part.label
      inp.name = part.name
      inp.inputMode = part.inputMode
      inp.setAttribute('autocomplete', part.autocomplete)
      inp.disabled = disabled
      inp.readOnly = !!options.readOnly
      inp.required = view.behavior === 'native' && part.required
      setAttr(inp, 'aria-required', view.behavior === 'aria' && part.required ? 'true' : null)
      setAttr(inp, 'aria-invalid', part.invalid ? 'true' : null)
      setAttr(inp, 'aria-describedby', part.describedBy ?? null)
    })

    this._error.textContent = view.error
    this._error.hidden = !view.error
    syncAddressField(this._root, view)
  }
}
