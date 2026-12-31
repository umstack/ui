import '@umstack/core/css/number-input'
import '@umstack/core/css/duration-field'
import { accessibilityAttributes, connectDurationField, createSvgIcon, DurationFieldState, syncDurationField } from '@umstack/core'
import type { DurationFieldLabels, DurationFieldOptions, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { DurationFieldLabels }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string) {
  const node = document.createElement(tag)
  node.className = className
  return node
}

function stepButton(step: '1' | '-1', path: string) {
  const button = el('button', 'number-input-stepper')
  button.type = 'button'
  button.dataset.durationStep = step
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

/** Hours-and-minutes duration field exposing both ISO 8601 (`PT1H30M`) and total minutes. */
export class UmDurationField extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'minutes', 'default-minutes', 'min', 'max', 'step',
    'allow-zero', 'clearable', 'hide-stepper', 'name', 'minutes-name', 'label', 'description', 'error-message',
    'required', 'disabled', 'readonly', 'variant', 'color', 'size', 'radius', 'label-placement', 'full-width', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-duration-field-${++UmDurationField._counter}`
  private _state: DurationFieldState | undefined
  private _initialValue: string | undefined
  private _initialMinutes: number | undefined
  private _disconnect: (() => void) | undefined
  private _labelOverrides: Partial<DurationFieldLabels> | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('div', 'number-input-wrapper duration-field')
  private readonly _label = el('label', 'number-input-label')
  private readonly _field = el('div', 'number-input-field-wrapper')
  private readonly _inner = el('div', 'number-input-inner-wrapper')
  private readonly _segments = el('div', 'duration-field-segments')
  private readonly _hours = el('input', 'duration-field-part')
  private readonly _hoursUnit = el('span', 'duration-field-unit')
  private readonly _minutes = el('input', 'duration-field-part')
  private readonly _minutesUnit = el('span', 'duration-field-unit')
  private readonly _clear = el('button', 'duration-field-clear')
  private readonly _steppers = el('div', 'number-input-stepper-wrapper')
  private readonly _increase = stepButton('1', 'M6 14l6-6 6 6')
  private readonly _decrease = stepButton('-1', 'M6 10l6 6 6-6')
  private readonly _helper = el('div', 'duration-field-helper')
  private readonly _desc = el('p', 'duration-field-description')
  private readonly _error = el('p', 'duration-field-error')
  private readonly _status = el('p', 'duration-field-status')
  private readonly _hiddenIso = el('input', 'duration-field-value')
  private readonly _hiddenMinutes = el('input', 'duration-field-minutes-value')
  private readonly _proxy = el('input', 'duration-field-proxy')

  connectedCallback() {
    if (!this._state) {
      this._initialValue = this.getAttribute('value') ?? this.getAttribute('default-value') ?? undefined
      const rawMins = this.getAttribute('minutes') ?? this.getAttribute('default-minutes')
      this._initialMinutes = rawMins !== null && rawMins !== '' ? Number(rawMins) : undefined
      this._state = new DurationFieldState(this._baseId, this._options())
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectDurationField(this._root, this._state, {
      onValueChange: (value, minutes) => this._emit('um-value-change', { value, minutes }),
      onMinutesChange: minutes => this._emit('um-minutes-change', { minutes }),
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
    if (name === 'minutes') this._state.setMinutes(next !== null && next !== '' ? Number(next) : null)
    this._render()
  }

  get value(): string { return this._state?.value ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? '' }
  set value(value: string) {
    this._state?.setValue(value)
    this.setAttribute('value', value)
    this._render()
  }

  get minutes(): number | null { return this._state?.minutes ?? null }
  set minutes(value: number | null) {
    this._state?.setMinutes(value)
    if (value === null) this.removeAttribute('minutes')
    else this.setAttribute('minutes', String(value))
    this._render()
  }

  get labels(): Partial<DurationFieldLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<DurationFieldLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  checkValidity() { return this._proxy.checkValidity() }
  reportValidity() { return this._proxy.reportValidity() }
  override focus(options?: FocusOptions) { this._hours.focus(options) }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): DurationFieldOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const parseBound = (raw?: string): string | number | undefined => {
      if (!raw) return
      return /^\d+$/.test(raw) ? Number(raw) : raw
    }
    const rawStep = attr('step')
    return {
      defaultValue: attr('default-value') ?? this._initialValue,
      defaultMinutes: attr('default-minutes') !== undefined ? Number(attr('default-minutes')) : this._initialMinutes,
      min: parseBound(attr('min')),
      max: parseBound(attr('max')),
      step: rawStep ? Number(rawStep) : undefined,
      allowZero: this.getAttribute('allow-zero') !== 'false',
      clearable: this.hasAttribute('clearable'),
      required: this.hasAttribute('required'),
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      label: attr('label'),
      ariaLabel: attr('aria-label'),
      ariaLabelledby: attr('aria-labelledby'),
      ariaDescribedby: attr('aria-describedby'),
      description: attr('description'),
      errorMessage: attr('error-message'),
      validationBehavior: attr('validation-behavior') as ValidationBehavior | undefined,
      labels: this._labelOverrides,
      i18n: getElementI18n(this),
    }
  }

  private _build() {
    this._label.htmlFor = this._hours.id = `${this._baseId}-hours`
    this._hours.type = this._minutes.type = 'text'
    this._hours.inputMode = this._minutes.inputMode = 'numeric'
    this._hours.autocomplete = this._minutes.autocomplete = 'off'
    this._segments.setAttribute('role', 'group')
    this._hours.setAttribute('role', 'spinbutton')
    this._minutes.setAttribute('role', 'spinbutton')
    this._hours.dataset.durationPart = 'hours'
    this._minutes.dataset.durationPart = 'minutes'
    this._hours.placeholder = '0'
    this._minutes.placeholder = '00'
    this._hoursUnit.setAttribute('aria-hidden', 'true')
    this._minutesUnit.setAttribute('aria-hidden', 'true')
    this._segments.append(this._hours, this._hoursUnit, this._minutes, this._minutesUnit)

    this._clear.type = 'button'
    this._clear.dataset.durationClear = ''
    this._clear.textContent = '×'
    this._steppers.append(this._increase, this._decrease)
    this._desc.id = `${this._baseId}-description`
    this._error.id = `${this._baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._helper.append(this._desc, this._error)
    this._status.setAttribute('role', 'status')
    this._hiddenIso.type = this._hiddenMinutes.type = 'hidden'
    this._proxy.type = 'text'
    this._proxy.tabIndex = -1
    this._proxy.setAttribute('aria-hidden', 'true')
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const disabled = !!options.disabled
    const labelPlacement = this.getAttribute('label-placement') || 'outside'

    setData(this._root, 'variant', this.getAttribute('variant') || 'flat')
    setData(this._root, 'color', this.getAttribute('color') || 'default')
    setData(this._root, 'size', this.getAttribute('size') || 'md')
    setData(this._root, 'radius', this.getAttribute('radius'))
    setData(this._root, 'labelPlacement', labelPlacement)
    setData(this._root, 'fullWidth', this.getAttribute('full-width') !== 'false' ? 'true' : null)
    setData(this._root, 'disabled', disabled ? 'true' : null)
    setData(this._root, 'required', options.required ? 'true' : null)
    setData(this._root, 'invalid', view.error ? 'true' : null)

    this._label.textContent = options.label ?? ''
    const inside = labelPlacement === 'inside'
    const steppers = !this.hasAttribute('hide-stepper') && !options.readOnly
    this._arrange(this._inner, [this._segments, view.canClear && this._clear, steppers && this._steppers])
    this._arrange(this._field, [inside && !!options.label && this._label, this._inner])
    this._arrange(this._root, [!inside && !!options.label && this._label, this._field, this._helper, this._status, this._hiddenIso, this._hiddenMinutes, this._proxy])

    setAttr(this._segments, 'aria-label', view.groupLabel ?? null)
    setAttr(this._segments, 'aria-labelledby', this.getAttribute('aria-labelledby'))
    this._hoursUnit.textContent = view.hoursUnit
    this._minutesUnit.textContent = view.minutesUnit
    for (const [input, ariaLabel, valueNow, maxVal] of [
      [this._hours, view.hoursLabel, view.hoursValue, undefined],
      [this._minutes, view.minutesLabel, view.minutesValue, 59],
    ] as const) {
      input.disabled = disabled
      input.readOnly = !!options.readOnly
      setAttr(input, 'aria-label', ariaLabel)
      setAttr(input, 'aria-describedby', view.describedBy ?? null)
      setAttr(input, 'aria-invalid', view.error ? 'true' : null)
      setAttr(input, 'aria-required', view.behavior === 'aria' && options.required ? 'true' : null)
      setAttr(input, 'aria-valuemin', '0')
      setAttr(input, 'aria-valuemax', maxVal !== undefined ? String(maxVal) : null)
      setAttr(input, 'aria-valuenow', view.minutes !== null ? String(valueNow) : null)
    }

    setAttr(this._clear, 'aria-label', view.clearLabel)
    setAttr(this._increase, 'aria-label', view.increaseLabel)
    setAttr(this._decrease, 'aria-label', view.decreaseLabel)
    this._increase.disabled = this._decrease.disabled = disabled

    this._desc.textContent = options.description ?? ''
    this._desc.hidden = !options.description
    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status

    setAttr(this._hiddenIso, 'name', this.getAttribute('name'))
    setAttr(this._hiddenMinutes, 'name', this.getAttribute('minutes-name'))
    this._hiddenIso.disabled = this._hiddenMinutes.disabled = disabled
    this._proxy.disabled = disabled
    this._proxy.required = view.behavior === 'native' && !!options.required && !options.readOnly
    syncDurationField(this._root, view)
  }

  private _arrange(parent: HTMLElement, nodes: (HTMLElement | false)[]) {
    const wanted = nodes.filter(node => node !== false)
    for (const child of [...parent.children]) if (!wanted.includes(child as HTMLElement)) child.remove()
    wanted.forEach((node, index) => {
      if (parent.children[index] !== node) parent.insertBefore(node, parent.children[index] ?? null)
    })
  }
}
