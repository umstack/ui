import '@umstack/core/css/phone-field'
import { accessibilityAttributes, connectPhoneField, PhoneFieldState, syncPhoneField } from '@umstack/core'
import type { PhoneFieldLabels, PhoneFieldOptions, PhoneFieldView, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { PhoneFieldLabels }

function element<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

function chevron() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  for (const [name, value] of Object.entries({
    'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  })) svg.setAttribute(name, value)
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', 'm6 9 6 6 6-6')
  svg.append(path)
  return svg
}

/** Phone number with a country. Emits `um-value-change` with `{ value, country }` and `um-country-change` with `{ country }`. */
export class UmPhoneField extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'default-country', 'countries', 'locale', 'name', 'placeholder',
    'autocomplete', 'label', 'description', 'error-message', 'required', 'disabled', 'readonly', 'variant', 'size', 'radius',
    'full-width', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-phone-field-${++UmPhoneField._counter}`
  private _state: PhoneFieldState | undefined
  private _initialValue = ''
  private _disconnect: (() => void) | undefined
  private _stopI18n: (() => void) | undefined
  private _labelOverrides: Partial<PhoneFieldLabels> | undefined
  private _validator: PhoneFieldOptions['validate']

  private readonly _root = element('div', 'phone-field')
  private readonly _label = element('label', 'phone-field-label')
  private readonly _button = element('button', 'phone-field-country')
  private readonly _buttonText = element('span', '')
  private readonly _popup = element('div', 'phone-field-popup')
  private readonly _search = element('input', 'phone-field-search')
  private readonly _list = element('div', 'phone-field-list')
  private readonly _empty = element('p', 'phone-field-empty')
  private readonly _input = element('input', 'phone-field-input')
  private readonly _hiddenInput = element('input', 'phone-field-value')
  private readonly _help = element('p', 'phone-field-description')
  private readonly _error = element('p', 'phone-field-error')
  private readonly _status = element('p', 'phone-field-status')

  connectedCallback() {
    if (!this._state) {
      this._initialValue = this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
      this._state = new PhoneFieldState(this._baseId, { ...this._options(), defaultValue: this._initialValue })
      this._build()
    }
    this._disconnect?.()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
    this._render()
    this._disconnect = connectPhoneField(this._root, this._state, {
      onValueChange: value => this._emit('um-value-change', { value, country: this.country }),
      onCountryChange: country => this._emit('um-country-change', { country }),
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
    this._render()
  }

  /** International number such as `+380671234567`, or an empty string. */
  get value(): string {
    return this._state?.value ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
  }
  set value(value: string) {
    // User edits leave the attribute alone, so assigning its old text again must still take effect.
    this._state?.setValue(value)
    this.setAttribute('value', value)
    this._render()
  }

  /** ISO region code of the current country. */
  get country(): string | undefined { return this._state?.country ?? this.getAttribute('default-country') ?? undefined }

  /** Translated strings for the parts the component names itself. */
  get labels(): Partial<PhoneFieldLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<PhoneFieldLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  /** Extra check for a number of the right length. Returns the message to show, or nothing when it is valid. */
  get validate(): PhoneFieldOptions['validate'] { return this._validator }
  set validate(validate: PhoneFieldOptions['validate']) {
    this._validator = validate
    this._render()
  }

  checkValidity() { return this._input.checkValidity() }
  reportValidity() { return this._input.reportValidity() }
  override focus(options?: FocusOptions) { this._input.focus(options) }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): PhoneFieldOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    const i18n = getElementI18n(this)
    return {
      defaultValue: text('default-value') ?? this._initialValue,
      defaultCountry: text('default-country'),
      countries: text('countries')?.split(/[\s,]+/).filter(Boolean),
      locale: text('locale') ?? i18n.locale,
      i18n,
      validate: this._validator,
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
    const { _baseId: baseId, _root: root, _label: label, _button: button, _popup: popup, _search: search, _list: list, _input: input } = this
    const attributes = (node: Element, values: Record<string, string>) => {
      for (const [name, value] of Object.entries(values)) node.setAttribute(name, value)
    }
    root.setAttribute('role', 'group')
    label.id = `${baseId}-label`
    label.htmlFor = input.id = `${baseId}-input`
    popup.id = `${baseId}-popup`
    list.id = `${baseId}-list`
    attributes(button, { type: 'button', 'aria-haspopup': 'dialog', 'aria-controls': popup.id })
    this._buttonText.dir = 'ltr'
    button.append(this._buttonText, chevron())
    attributes(popup, { popover: 'manual', role: 'dialog' })
    attributes(search, {
      type: 'text', role: 'combobox', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', enterkeyhint: 'go',
      'aria-autocomplete': 'list', 'aria-haspopup': 'listbox', 'aria-controls': list.id,
    })
    list.setAttribute('role', 'listbox')
    this._empty.setAttribute('aria-hidden', 'true')
    popup.append(search, list, this._empty)
    attributes(input, { type: 'tel', dir: 'ltr' })
    this._hiddenInput.type = 'hidden'
    this._help.id = `${baseId}-description`
    this._error.id = `${baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')
    const control = element('div', 'phone-field-control')
    control.append(button, popup, input)
    root.append(label, control, this._hiddenInput, this._help, this._error, this._status)
    this.replaceChildren(root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const { _root: root, _button: button, _search: search, _input: input, _hiddenInput: hiddenInput } = this
    setData(root, 'variant', this.getAttribute('variant') || 'flat')
    setData(root, 'size', this.getAttribute('size') || 'md')
    setData(root, 'radius', this.getAttribute('radius'))
    setData(root, 'fullWidth', this.hasAttribute('full-width') ? 'true' : null)
    setData(root, 'disabled', options.disabled ? 'true' : null)
    setData(root, 'required', options.required ? 'true' : null)
    setData(root, 'invalid', view.error ? 'true' : null)
    setAttr(root, 'aria-label', view.groupLabel ?? null)
    setAttr(root, 'aria-labelledby', view.groupLabelledby ?? null)

    this._fill(this._label, options.label)
    if (this._buttonText.textContent !== view.countryText) this._buttonText.textContent = view.countryText
    setAttr(button, 'aria-label', view.countryLabel)
    setAttr(button, 'aria-expanded', String(view.open))
    button.disabled = view.locked

    setAttr(this._popup, 'aria-label', view.labels.country)
    const i18n = options.i18n ?? getElementI18n(this)
    if (i18n.hasProvider) this._popup.dir = i18n.direction
    else this._popup.removeAttribute('dir')
    setAttr(search, 'aria-label', view.labels.search)
    setAttr(search, 'placeholder', view.labels.search)
    setAttr(search, 'aria-expanded', String(view.entries.length > 0))
    setAttr(search, 'aria-activedescendant', view.activeId ?? null)
    this._renderEntries(view)

    setAttr(input, 'autocomplete', this.getAttribute('autocomplete') ?? 'tel')
    setAttr(input, 'placeholder', this.getAttribute('placeholder'))
    input.disabled = !!options.disabled
    input.readOnly = !!options.readOnly
    input.required = view.behavior === 'native' && !!options.required
    setAttr(input, 'aria-required', view.behavior === 'aria' && options.required ? 'true' : null)
    setAttr(input, 'aria-label', view.inputLabel ?? null)
    setAttr(input, 'aria-labelledby', options.ariaLabelledby ?? null)
    setAttr(input, 'aria-describedby', view.describedBy ?? null)
    setAttr(input, 'aria-invalid', view.error ? 'true' : null)

    setAttr(hiddenInput, 'name', this.getAttribute('name'))
    hiddenInput.disabled = !!options.disabled
    this._fill(this._help, options.description)
    this._fill(this._error, view.error)
    // Rewriting identical text could make a screen reader repeat it.
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    syncPhoneField(root, this._state)
  }

  private _fill(node: HTMLElement, text = '') {
    if (node.textContent !== text) node.textContent = text
    node.hidden = !text
  }

  private _renderEntries(view: PhoneFieldView) {
    const list = this._list
    list.hidden = !view.entries.length
    setAttr(list, 'aria-label', view.labels.country)
    this._empty.hidden = view.entries.length > 0
    if (this._empty.textContent !== view.labels.empty) this._empty.textContent = view.labels.empty
    // Reuse options by country: moving the highlight touches two of them.
    const existing = new Map([...list.children].map(option => [(option as HTMLElement).dataset.country, option as HTMLElement]))
    const options = view.entries.map(entry => {
      let option = existing.get(entry.code)
      if (!option) {
        option = element('div', 'phone-field-option')
        option.id = entry.id
        option.dataset.country = entry.code
        option.setAttribute('role', 'option')
        const code = element('span', 'phone-field-option-code')
        code.dir = 'ltr'
        code.textContent = entry.callingCode
        option.append(element('span', 'phone-field-option-name'), code)
      }
      const name = option.firstElementChild!
      if (name.textContent !== entry.name) name.textContent = entry.name
      setAttr(option, 'aria-selected', String(entry.selected))
      setData(option, 'active', entry.active ? 'true' : null)
      return option
    })
    if (options.length !== list.children.length || options.some((option, index) => list.children[index] !== option)) {
      list.replaceChildren(...options)
    }
  }
}
