import { accessibilityAttributes, syncAriaAttributes } from '@umstack/core'
import '@umstack/core/css/input'
import { createXIcon } from '../icons.js'

export class UmInput extends HTMLElement {
  static observedAttributes = [...accessibilityAttributes,
    'variant', 'color', 'size', 'radius', 'label-placement', 'validation-state',
    'type', 'name', 'value', 'placeholder', 'label', 'description',
    'error-message', 'disabled', 'readonly', 'required', 'clearable',
    'autocomplete', 'minlength', 'maxlength', 'min', 'max', 'step', 'pattern',
  ]

  private static _counter = 0

  private _wrapper: HTMLDivElement | null = null
  private _mainWrapper: HTMLDivElement | null = null
  private _fieldWrapper: HTMLDivElement | null = null
  private _innerWrapper: HTMLDivElement | null = null
  private _input: HTMLInputElement | null = null
  private _labelEl: HTMLLabelElement | null = null
  private _clearBtn: HTMLButtonElement | null = null
  private _helperEl: HTMLDivElement | null = null
  private _helperTextEl: HTMLSpanElement | null = null
  private readonly _baseId = `um-input-${UmInput._counter++}`
  private _controller: AbortController | undefined
  private _initialValue: string | undefined

  connectedCallback() {
    this._initialValue ??= this.getAttribute('value') ?? ''
    if (!this._wrapper) this._buildDom()
    this._bindEvents()
    this._patch()
    syncAriaAttributes(this, this._input)
  }

  disconnectedCallback() {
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
    wrapper.className = 'input-wrapper'

    const mainWrapper = document.createElement('div')
    mainWrapper.className = 'input-main-wrapper'

    const fieldWrapper = document.createElement('div')
    fieldWrapper.className = 'input-field-wrapper'

    const innerWrapper = document.createElement('div')
    innerWrapper.className = 'input-inner-wrapper'

    const input = document.createElement('input')
    input.className = 'input'
    input.id = inputId
    input.defaultValue = this._initialValue ?? ''
    input.value = this._initialValue ?? ''

    innerWrapper.appendChild(input)
    fieldWrapper.appendChild(innerWrapper)
    mainWrapper.appendChild(fieldWrapper)
    wrapper.appendChild(mainWrapper)

    this._wrapper = wrapper
    this._mainWrapper = mainWrapper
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

    if (this._clearBtn) this._bindClearButton(this._clearBtn, signal)
  }

  private _bindClearButton(clearBtn: HTMLButtonElement, signal: AbortSignal) {
    clearBtn.addEventListener('click', () => {
      const input = this._input
      if (!this.isConnected || !input || input.disabled || input.readOnly) return
      input.value = ''
      input.focus()
      this.dispatchEvent(new CustomEvent('um-clear', {
        bubbles: true,
        composed: true,
      }))
      this.dispatchEvent(new CustomEvent('um-value-change', {
        detail: { value: '' },
        bubbles: true,
        composed: true,
      }))
    }, { signal })
  }

  private _patch() {
    const wrapper = this._wrapper!
    const mainWrapper = this._mainWrapper!
    const fieldWrapper = this._fieldWrapper!
    const innerWrapper = this._innerWrapper!
    const input = this._input!

    const baseId = this.id || this._baseId
    const inputId = `${baseId}-field`
    const helperId = `${baseId}-helper`
    if (input.id !== inputId) input.id = inputId

    const variant = this.getAttribute('variant')
    const color = this.getAttribute('color')
    const size = this.getAttribute('size')
    const radius = this.getAttribute('radius')
    const labelPlacement = this.getAttribute('label-placement') || 'outside'
    const errorMessage = this.getAttribute('error-message')
    const description = this.getAttribute('description')
    const validationState = errorMessage ? 'invalid' : this.getAttribute('validation-state')
    const type = this.getAttribute('type') || 'text'
    const name = this.getAttribute('name')
    const placeholder = this.getAttribute('placeholder') || ' '
    const label = this.getAttribute('label')
    const isDisabled = this.hasAttribute('disabled')
    const isReadonly = this.hasAttribute('readonly')
    const isRequired = this.hasAttribute('required')
    const isClearable = this.getAttribute('clearable') !== 'false'
    const autocomplete = this.getAttribute('autocomplete')
    const minlength = this.getAttribute('minlength')
    const maxlength = this.getAttribute('maxlength')
    const min = this.getAttribute('min')
    const max = this.getAttribute('max')
    const step = this.getAttribute('step')
    const pattern = this.getAttribute('pattern')
    const isInvalid = validationState === 'invalid'

    setData(wrapper, 'variant', variant)
    setData(wrapper, 'color', color)
    setData(wrapper, 'size', size)
    setData(wrapper, 'radius', radius)
    setData(wrapper, 'labelPlacement', labelPlacement)
    setData(wrapper, 'validationState', validationState)
    setData(wrapper, 'disabled', isDisabled ? 'true' : null)
    setData(wrapper, 'required', isRequired ? 'true' : null)
    setData(wrapper, 'invalid', isInvalid ? 'true' : null)

    // Label placement without destroying input
    if (label) {
      if (!this._labelEl) {
        this._labelEl = document.createElement('label')
        this._labelEl.className = 'input-label'
      }
      if (this._labelEl.textContent !== label) this._labelEl.textContent = label
      if (this._labelEl.htmlFor !== inputId) this._labelEl.htmlFor = inputId
      if (labelPlacement === 'inside') {
        if (this._labelEl.parentNode !== fieldWrapper || this._labelEl.nextSibling !== innerWrapper) {
          fieldWrapper.insertBefore(this._labelEl, innerWrapper)
        }
      } else if (labelPlacement === 'outside' || labelPlacement === 'outside-left') {
        if (this._labelEl.parentNode !== wrapper || this._labelEl.nextSibling !== mainWrapper) {
          wrapper.insertBefore(this._labelEl, mainWrapper)
        }
      } else if (this._labelEl.parentNode) {
        this._labelEl.remove()
      }
    } else if (this._labelEl?.parentNode) {
      this._labelEl.remove()
    }

    if (input.type !== type) input.type = type
    if (input.placeholder !== placeholder) input.placeholder = placeholder
    setAttr(input, 'name', name)
    if (input.disabled !== isDisabled) input.disabled = isDisabled
    if (input.readOnly !== isReadonly) input.readOnly = isReadonly
    if (input.required !== isRequired) input.required = isRequired
    setAttr(input, 'autocomplete', autocomplete)
    setAttr(input, 'aria-invalid', isInvalid ? 'true' : null)
    setAttr(input, 'minlength', minlength)
    setAttr(input, 'maxlength', maxlength)
    setAttr(input, 'min', min)
    setAttr(input, 'max', max)
    setAttr(input, 'step', step)
    setAttr(input, 'pattern', pattern)
    setAttr(input, 'aria-describedby', description || errorMessage ? helperId : null)

    // Clear button
    const showClear = isClearable && !isDisabled && !isReadonly
    if (showClear) {
      if (!this._clearBtn) {
        const clearBtn = document.createElement('button')
        clearBtn.type = 'button'
        clearBtn.className = 'input-clear-btn'
        clearBtn.setAttribute('aria-label', 'Clear input')
        clearBtn.tabIndex = -1
        clearBtn.appendChild(createXIcon())
        this._clearBtn = clearBtn
        if (this._controller) this._bindClearButton(clearBtn, this._controller.signal)
      }
      if (this._clearBtn.parentNode !== innerWrapper) innerWrapper.appendChild(this._clearBtn)
    } else if (this._clearBtn?.parentNode) {
      this._clearBtn.remove()
    }

    // Helper text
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
}

function setAttr(el: Element, name: string, value: string | null) {
  if (value == null) {
    if (el.hasAttribute(name)) el.removeAttribute(name)
  } else if (el.getAttribute(name) !== value) {
    el.setAttribute(name, value)
  }
}

function setData(el: HTMLElement, name: string, value: string | null) {
  if (value == null) {
    if (name in el.dataset) delete el.dataset[name]
  } else if (el.dataset[name] !== value) {
    el.dataset[name] = value
  }
}
