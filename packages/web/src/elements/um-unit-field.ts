import '@umstack/core/css/unit-field'
import { accessibilityAttributes, connectUnitField, syncUnitField, UnitFieldState } from '@umstack/core'
import type { UnitFieldLabels, UnitFieldOptions, UnitOption, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { UnitFieldLabels, UnitOption }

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

/** Measurement field with a fixed or selectable unit read alongside the value. */
export class UmUnitField extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'unit', 'default-unit', 'unit-symbol', 'unit-label',
    'units', 'min', 'max', 'step', 'allow-negative', 'locale', 'name', 'unit-name', 'placeholder', 'label',
    'description', 'error-message', 'required', 'disabled', 'readonly', 'variant', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-unit-field-${++UmUnitField._counter}`
  private _state: UnitFieldState | undefined
  private _initialValue = ''
  private _initialUnit: string | undefined
  private _disconnect: (() => void) | undefined
  private _unitsProp: readonly UnitOption[] | undefined
  private _labelOverrides: Partial<UnitFieldLabels> | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('div', 'unit-field')
  private readonly _label = el('label', 'unit-field-label')
  private readonly _box = el('div', 'unit-field-box')
  private readonly _input = el('input', 'unit-field-input')
  private readonly _symbol = el('span', 'unit-field-symbol')
  private readonly _select = el('select', 'unit-field-select')
  private readonly _helper = el('div', 'unit-field-helper')
  private readonly _help = el('p', 'unit-field-description')
  private readonly _error = el('p', 'unit-field-error')
  private readonly _unitNote = el('span', 'unit-field-note')
  private readonly _status = el('p', 'unit-field-status')
  private readonly _hiddenValue = el('input', 'unit-field-value')
  private readonly _hiddenUnit = el('input', 'unit-field-unit-value')

  connectedCallback() {
    if (!this._state) {
      this._initialValue = this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
      this._initialUnit = this.getAttribute('unit') ?? this.getAttribute('default-unit') ?? undefined
      this._state = new UnitFieldState(this._baseId, this._options())
      if (this.hasAttribute('value')) this._state.setValue(this._initialValue)
      if (this.hasAttribute('unit')) this._state.setUnit(this._initialUnit ?? '')
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectUnitField(this._root, this._state, {
      onValueChange: value => this._emit('um-value-change', { value }),
      onUnitChange: unit => this._emit('um-unit-change', { unit }),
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
    if (name === 'value') this._state.setValue(next ?? '')
    if (name === 'unit' && next !== null) this._state.setUnit(next)
    this._render()
  }

  get value(): string { return this._state?.value ?? this.getAttribute('value') ?? '' }
  set value(val: string) {
    this._state?.setValue(val)
    this.setAttribute('value', val)
    this._render()
  }

  get unit(): string { return this._state?.unit ?? this.getAttribute('unit') ?? '' }
  set unit(val: string) {
    this._state?.setUnit(val)
    this.setAttribute('unit', val)
    this._render()
  }

  get units(): readonly UnitOption[] {
    return this._unitsProp ?? parseJson<UnitOption[]>(this.getAttribute('units')) ?? []
  }
  set units(value: readonly UnitOption[] | undefined) {
    this._unitsProp = value
    this._render()
  }

  get labels(): Partial<UnitFieldLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<UnitFieldLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): UnitFieldOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      defaultValue: text('default-value') ?? this._initialValue,
      defaultUnit: text('default-unit') ?? this._initialUnit,
      unit: this.units.length > 1 ? undefined : text('unit'),
      unitSymbol: text('unit-symbol'),
      unitLabel: text('unit-label'),
      units: this.units,
      min: text('min'),
      max: text('max'),
      step: text('step'),
      allowNegative: this.hasAttribute('allow-negative'),
      locale: text('locale'),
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
    this._label.htmlFor = this._input.id = `${this._baseId}-input`
    this._input.type = 'text'
    this._input.inputMode = 'decimal'
    this._input.autocomplete = 'off'
    this._symbol.setAttribute('aria-hidden', 'true')
    this._help.id = `${this._baseId}-description`
    this._error.id = `${this._baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._unitNote.id = `${this._baseId}-unit`
    this._status.setAttribute('role', 'status')
    this._hiddenValue.type = this._hiddenUnit.type = 'hidden'
    this._box.append(this._input, this._symbol, this._select)
    this._helper.append(this._help, this._error)
    this._root.append(this._label, this._box, this._helper, this._unitNote, this._status, this._hiddenValue, this._hiddenUnit)
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const disabled = !!options.disabled
    const selectable = view.units.length > 0

    setData(this._root, 'variant', this.getAttribute('variant') || 'flat')
    setData(this._root, 'disabled', disabled ? 'true' : null)
    setData(this._root, 'required', options.required ? 'true' : null)
    setData(this._root, 'invalid', view.error ? 'true' : null)

    this._label.textContent = options.label ?? ''
    this._label.hidden = !options.label

    setAttr(this._input, 'placeholder', this.getAttribute('placeholder'))
    this._input.disabled = disabled
    this._input.readOnly = !!options.readOnly
    this._input.required = view.behavior === 'native' && !!options.required
    setAttr(this._input, 'aria-required', view.behavior === 'aria' && options.required ? 'true' : null)
    setAttr(this._input, 'aria-label', view.inputLabel ?? null)
    setAttr(this._input, 'aria-labelledby', options.ariaLabelledby ?? null)
    setAttr(this._input, 'aria-describedby', view.describedBy ?? null)
    setAttr(this._input, 'aria-invalid', view.error ? 'true' : null)

    this._symbol.textContent = view.symbol
    this._symbol.hidden = selectable || !view.symbol
    this._select.hidden = !selectable
    this._select.disabled = view.locked
    setAttr(this._select, 'aria-label', view.unitSelectLabel)
    if (selectable) {
      const opts = [...this._select.options]
      const same = opts.length === view.units.length
        && view.units.every((u, i) => opts[i]!.value === u.value && opts[i]!.text === u.symbol)
      if (!same) this._select.replaceChildren(...view.units.map(u => new Option(u.symbol, u.value)))
    }

    this._unitNote.textContent = view.unitName
    this._unitNote.hidden = selectable || !view.unitName
    this._help.textContent = options.description ?? ''
    this._help.hidden = !options.description
    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status

    setAttr(this._hiddenValue, 'name', this.getAttribute('name'))
    setAttr(this._hiddenUnit, 'name', this.getAttribute('unit-name'))
    this._hiddenValue.disabled = this._hiddenUnit.disabled = disabled
    syncUnitField(this._root, view)
  }
}
