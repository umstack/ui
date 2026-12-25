import { accessibilityAttributes, stepNumberValue, syncAriaAttributes } from '@umstack/core'
import '@umstack/core/css/number-input'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export class UmNumberInput extends HTMLElement {
  static observedAttributes = [...accessibilityAttributes,
    'variant', 'color', 'size', 'radius', 'label-placement',
    'name', 'value', 'min', 'max', 'step', 'placeholder',
    'label', 'description', 'error-message', 'locale',
    'disabled', 'readonly', 'required',
    'hide-stepper', 'full-width',
  ]

  private static _counter = 0

  private _wrapper: HTMLDivElement | null = null
  private _fieldWrapper: HTMLDivElement | null = null
  private _innerWrapper: HTMLDivElement | null = null
  private _input: HTMLInputElement | null = null
  private _labelEl: HTMLLabelElement | null = null
  private _stepperWrapper: HTMLDivElement | null = null
  private _incBtn: HTMLButtonElement | null = null
  private _decBtn: HTMLButtonElement | null = null
  private _helperEl: HTMLDivElement | null = null
  private _helperTextEl: HTMLSpanElement | null = null
  private readonly _baseId = `um-number-input-${UmNumberInput._counter++}`
  private _controller: AbortController | undefined
  private _stopI18n: (() => void) | undefined
  private _initialValue: string | undefined

  connectedCallback() {
    this._initialValue ??= this.getAttribute('value') ?? ''
    if (!this._wrapper) this._buildDom()
    this._bindEvents()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._patch())
    this._patch()
    syncAriaAttributes(this, this._input)
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._controller?.abort()
    this._controller = undefined
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (!this.isConnected || oldValue === newValue) return

    if (name === 'value') {
      this._initialValue = newValue ?? ''
      if (this._input) {
        this._input.defaultValue = this._initialValue
        this._input.value = this._initialValue
      }
      return
    }

    if (!this._wrapper) {
      this._buildDom()
      this._bindEvents()
    }
    this._patch()
    syncAriaAttributes(this, this._input)
  }

  private _buildDom() {
    const baseId = this.id || this._baseId
    const inputId = `${baseId}-field`

    const wrapper = document.createElement('div')
    wrapper.className = 'number-input-wrapper'

    const fieldWrapper = document.createElement('div')
    fieldWrapper.className = 'number-input-field-wrapper'

    const innerWrapper = document.createElement('div')
    innerWrapper.className = 'number-input-inner-wrapper'

    const input = document.createElement('input')
    input.className = 'number-input'
    input.id = inputId
    input.type = 'text'
    input.inputMode = 'decimal'
    input.defaultValue = this._initialValue ?? ''
    input.value = this._initialValue ?? ''
    input.autocomplete = 'off'

    innerWrapper.appendChild(input)
    fieldWrapper.appendChild(innerWrapper)
    wrapper.appendChild(fieldWrapper)

    this._wrapper = wrapper
    this._fieldWrapper = fieldWrapper
    this._innerWrapper = innerWrapper
    this._input = input

    this.replaceChildren(wrapper)
  }

  private _bindEvents() {
    const input = this._input
    if (!input) return
    this._controller?.abort()
    this._controller = new AbortController()
    const { signal } = this._controller

    input.addEventListener('input', () => {
      if (!this.isConnected || input.disabled || input.readOnly) return
      this.dispatchEvent(new CustomEvent('um-value-change', {
        detail: { value: input.value },
        bubbles: true,
        composed: true,
      }))
    }, { signal })

    input.addEventListener('keydown', event => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
      if (!this.isConnected || input.disabled || input.readOnly) return
      event.preventDefault()
      this._step(input, event.key === 'ArrowUp' ? 'up' : 'down')
    }, { signal })

    if (this._incBtn) this._bindStepperButton(this._incBtn, 'up', signal)
    if (this._decBtn) this._bindStepperButton(this._decBtn, 'down', signal)
  }

  private _bindStepperButton(btn: HTMLButtonElement, direction: 'up' | 'down', signal: AbortSignal) {
    btn.addEventListener('click', () => {
      if (this.isConnected && this._input) this._step(this._input, direction)
    }, { signal })
  }

  private _ensureStepper() {
    if (this._stepperWrapper) return
    const i18n = getElementI18n(this)
    const stepperWrapper = document.createElement('div')
    stepperWrapper.className = 'number-input-stepper-wrapper'
    const incBtn = this._createStepperButton('up', i18n.t('numberInput.increase', 'Increase value'))
    const decBtn = this._createStepperButton('down', i18n.t('numberInput.decrease', 'Decrease value'))
    stepperWrapper.append(incBtn, decBtn)
    this._stepperWrapper = stepperWrapper
    this._incBtn = incBtn
    this._decBtn = decBtn
    if (this._controller) {
      this._bindStepperButton(incBtn, 'up', this._controller.signal)
      this._bindStepperButton(decBtn, 'down', this._controller.signal)
    }
  }

  private _patch() {
    const wrapper = this._wrapper!
    const fieldWrapper = this._fieldWrapper!
    const innerWrapper = this._innerWrapper!
    const input = this._input!

    const baseId = this.id || this._baseId
    const inputId = `${baseId}-field`
    const helperId = `${baseId}-helper`
    if (input.id !== inputId) input.id = inputId

    const variant = this.getAttribute('variant') || null
    const color = this.getAttribute('color') || null
    const size = this.getAttribute('size') || null
    const radius = this.getAttribute('radius') || null
    const labelPlacement = this.getAttribute('label-placement') || 'outside'
    const name = this.getAttribute('name') || null
    const min = this.getAttribute('min') || null
    const max = this.getAttribute('max') || null
    const step = this.getAttribute('step') || null
    const placeholder = this.getAttribute('placeholder') || ''
    const label = this.getAttribute('label')
    const description = this.getAttribute('description')
    const errorMessage = this.getAttribute('error-message')
    const isDisabled = this.hasAttribute('disabled')
    const isReadonly = this.hasAttribute('readonly')
    const isRequired = this.hasAttribute('required')
    const hideStepper = this.hasAttribute('hide-stepper')
    const fullWidth = this.getAttribute('full-width') !== 'false'
    const isInvalid = errorMessage != null && errorMessage !== ''

    setData(wrapper, 'variant', variant)
    setData(wrapper, 'color', color)
    setData(wrapper, 'size', size)
    setData(wrapper, 'radius', radius)
    setData(wrapper, 'labelPlacement', labelPlacement)
    setData(wrapper, 'disabled', isDisabled ? 'true' : null)
    setData(wrapper, 'required', isRequired ? 'true' : null)
    setData(wrapper, 'invalid', isInvalid ? 'true' : null)
    setData(wrapper, 'fullWidth', fullWidth ? 'true' : null)

    if (label) {
      if (!this._labelEl) {
        this._labelEl = document.createElement('label')
        this._labelEl.className = 'number-input-label'
      }
      if (this._labelEl.textContent !== label) this._labelEl.textContent = label
      if (this._labelEl.htmlFor !== inputId) this._labelEl.htmlFor = inputId
      if (labelPlacement === 'inside') {
        if (this._labelEl.parentNode !== fieldWrapper || this._labelEl.nextSibling !== innerWrapper) {
          fieldWrapper.insertBefore(this._labelEl, innerWrapper)
        }
      } else if (this._labelEl.parentNode !== wrapper || this._labelEl.nextSibling !== fieldWrapper) {
        wrapper.insertBefore(this._labelEl, fieldWrapper)
      }
    } else if (this._labelEl?.parentNode) {
      this._labelEl.remove()
    }

    setAttr(input, 'placeholder', placeholder || null)
    setAttr(input, 'name', name)
    if (input.disabled !== isDisabled) input.disabled = isDisabled
    if (input.readOnly !== isReadonly) input.readOnly = isReadonly
    if (input.required !== isRequired) input.required = isRequired
    setAttr(input, 'min', min)
    setAttr(input, 'max', max)
    setAttr(input, 'step', step)
    setAttr(input, 'aria-invalid', isInvalid ? 'true' : null)
    setAttr(input, 'aria-describedby', description || errorMessage ? helperId : null)

    if (!hideStepper && !isReadonly) {
      this._ensureStepper()
      const i18n = getElementI18n(this)
      this._incBtn!.setAttribute('aria-label', i18n.t('numberInput.increase', 'Increase value'))
      this._decBtn!.setAttribute('aria-label', i18n.t('numberInput.decrease', 'Decrease value'))
      if (this._incBtn!.disabled !== isDisabled) this._incBtn!.disabled = isDisabled
      if (this._decBtn!.disabled !== isDisabled) this._decBtn!.disabled = isDisabled
      if (this._stepperWrapper!.parentNode !== innerWrapper) innerWrapper.appendChild(this._stepperWrapper!)
    } else if (this._stepperWrapper?.parentNode) {
      this._stepperWrapper.remove()
    }

    if (errorMessage || description) {
      if (!this._helperEl) {
        this._helperEl = document.createElement('div')
        this._helperEl.className = 'input-helper'
        this._helperTextEl = document.createElement('span')
        this._helperEl.appendChild(this._helperTextEl)
      }
      if (this._helperEl.id !== helperId) this._helperEl.id = helperId
      const nextClass = errorMessage ? 'input-error' : 'input-description'
      const nextText = errorMessage || description || ''
      if (this._helperTextEl!.className !== nextClass) this._helperTextEl!.className = nextClass
      if (this._helperTextEl!.textContent !== nextText) this._helperTextEl!.textContent = nextText
      if (this._helperEl.parentNode !== wrapper) wrapper.appendChild(this._helperEl)
    } else if (this._helperEl?.parentNode) {
      this._helperEl.remove()
    }
  }

  private _createStepperButton(direction: 'up' | 'down', ariaLabel: string): HTMLButtonElement {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'number-input-stepper'
    btn.setAttribute('aria-label', ariaLabel)

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.classList.add('number-input-stepper-icon')
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('fill', 'none')
    svg.setAttribute('stroke', 'currentColor')
    svg.setAttribute('stroke-width', '2.25')
    svg.setAttribute('stroke-linecap', 'round')
    svg.setAttribute('stroke-linejoin', 'round')

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', direction === 'up' ? 'M6 14l6-6 6 6' : 'M6 10l6 6 6-6')
    svg.appendChild(path)
    btn.appendChild(svg)

    return btn
  }

  private _step(input: HTMLInputElement, direction: 'up' | 'down') {
    if (input.disabled || input.readOnly) return

    const attribute = (name: string) => {
      const value = input.getAttribute(name)
      return value ? Number(value) : undefined
    }
    input.value = stepNumberValue(input.value, direction === 'up' ? 1 : -1, {
      step: attribute('step'), min: attribute('min'), max: attribute('max'),
      locale: this.getAttribute('locale') ?? getElementI18n(this).locale,
    })
    input.focus()
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
}
