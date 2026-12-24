import { accessibilityAttributes, syncAriaAttributes } from '@umstack/core'
import '@umstack/core/css/textarea'
import { createXIcon } from '../icons.js'

export class UmTextarea extends HTMLElement {
  static observedAttributes = [...accessibilityAttributes,
    'variant', 'color', 'size', 'radius', 'label-placement',
    'name', 'value', 'placeholder', 'label', 'description',
    'error-message', 'rows', 'disabled', 'readonly', 'required',
    'clearable', 'minlength', 'maxlength',
  ]

  private static _counter = 0

  private _textarea: HTMLTextAreaElement | null = null
  private _wrapper: HTMLElement | null = null
  private _fieldWrapper: HTMLElement | null = null
  private _labelEl: HTMLLabelElement | null = null
  private _innerWrapper: HTMLElement | null = null
  private _helperEl: HTMLElement | null = null
  private _helperTextEl: HTMLSpanElement | null = null
  private _clearBtn: HTMLButtonElement | null = null
  private _controller: AbortController | undefined
  private _initialValue: string | undefined
  private readonly _baseId = `um-textarea-${UmTextarea._counter++}`

  connectedCallback() {
    this._initialValue ??= this.getAttribute('value') ?? ''
    if (!this._wrapper) this._buildDom()
    this._bindEvents()
    this._patch()
    syncAriaAttributes(this, this._textarea)
  }

  disconnectedCallback() {
    this._controller?.abort()
    this._controller = undefined
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (!this.isConnected || oldValue === newValue || !this._textarea) return

    if (name === 'value') {
      this._initialValue = newValue ?? ''
      this._textarea.defaultValue = this._initialValue
      this._textarea.value = this._initialValue
      return
    }

    this._patch()
    syncAriaAttributes(this, this._textarea)
  }

  private _buildDom() {
    const baseId = this.id || this._baseId
    const textareaId = `${baseId}-field`

    const wrapper = document.createElement('div')
    wrapper.className = 'textarea-wrapper'

    const fieldWrapper = document.createElement('div')
    fieldWrapper.className = 'textarea-field-wrapper'

    const innerWrapper = document.createElement('div')
    innerWrapper.className = 'textarea-inner-wrapper'

    const textarea = document.createElement('textarea')
    textarea.className = 'textarea'
    textarea.id = textareaId
    textarea.defaultValue = this._initialValue ?? ''
    textarea.value = this._initialValue ?? ''

    innerWrapper.appendChild(textarea)
    fieldWrapper.appendChild(innerWrapper)
    wrapper.appendChild(fieldWrapper)

    this._wrapper = wrapper
    this._fieldWrapper = fieldWrapper
    this._innerWrapper = innerWrapper
    this._textarea = textarea

    this.replaceChildren(wrapper)
  }

  private _bindEvents() {
    const textarea = this._textarea
    if (!textarea) return
    this._controller?.abort()
    this._controller = new AbortController()
    const { signal } = this._controller

    textarea.addEventListener('input', () => {
      if (!this.isConnected || textarea.disabled || textarea.readOnly) return
      this.dispatchEvent(new CustomEvent('um-value-change', {
        detail: { value: textarea.value },
        bubbles: true,
        composed: true,
      }))
    }, { signal })

    if (this._clearBtn) this._bindClearButton(this._clearBtn, signal)
  }

  private _bindClearButton(clearBtn: HTMLButtonElement, signal: AbortSignal) {
    clearBtn.addEventListener('click', () => {
      const textarea = this._textarea
      if (!this.isConnected || !textarea || textarea.disabled || textarea.readOnly) return
      textarea.value = ''
      textarea.focus()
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
    const fieldWrapper = this._fieldWrapper!
    const innerWrapper = this._innerWrapper!
    const textarea = this._textarea!

    const baseId = this.id || this._baseId
    const textareaId = `${baseId}-field`
    const helperId = `${baseId}-helper`
    if (textarea.id !== textareaId) textarea.id = textareaId

    const variant = this.getAttribute('variant')
    const color = this.getAttribute('color')
    const size = this.getAttribute('size')
    const radius = this.getAttribute('radius')
    const labelPlacement = this.getAttribute('label-placement') || 'outside'
    const name = this.getAttribute('name')
    const placeholder = this.getAttribute('placeholder') || ' '
    const label = this.getAttribute('label')
    const description = this.getAttribute('description')
    const errorMessage = this.getAttribute('error-message')
    const rows = this.getAttribute('rows')
    const isDisabled = this.hasAttribute('disabled')
    const isReadonly = this.hasAttribute('readonly')
    const isRequired = this.hasAttribute('required')
    const isClearable = this.getAttribute('clearable') !== 'false'
    const minlength = this.getAttribute('minlength')
    const maxlength = this.getAttribute('maxlength')
    const isInvalid = errorMessage != null && errorMessage !== ''

    setData(wrapper, 'variant', variant)
    setData(wrapper, 'color', color)
    setData(wrapper, 'size', size)
    setData(wrapper, 'radius', radius)
    setData(wrapper, 'labelPlacement', labelPlacement)
    setData(wrapper, 'disabled', isDisabled ? 'true' : null)
    setData(wrapper, 'required', isRequired ? 'true' : null)
    setData(wrapper, 'invalid', isInvalid ? 'true' : null)

    // Move or update label without replacing textarea
    if (label) {
      if (!this._labelEl) {
        this._labelEl = document.createElement('label')
        this._labelEl.className = 'textarea-label'
      }
      if (this._labelEl.textContent !== label) this._labelEl.textContent = label
      if (this._labelEl.htmlFor !== textareaId) this._labelEl.htmlFor = textareaId
      if (labelPlacement === 'inside') {
        if (this._labelEl.parentNode !== fieldWrapper || this._labelEl.nextSibling !== innerWrapper) {
          fieldWrapper.insertBefore(this._labelEl, innerWrapper)
        }
      } else if (labelPlacement === 'outside' || labelPlacement === 'outside-left') {
        if (this._labelEl.parentNode !== wrapper || this._labelEl.nextSibling !== fieldWrapper) {
          wrapper.insertBefore(this._labelEl, fieldWrapper)
        }
      } else if (this._labelEl.parentNode) {
        this._labelEl.remove()
      }
    } else if (this._labelEl?.parentNode) {
      this._labelEl.remove()
    }

    if (textarea.placeholder !== placeholder) textarea.placeholder = placeholder
    setAttr(textarea, 'name', name)
    if (textarea.disabled !== isDisabled) textarea.disabled = isDisabled
    if (textarea.readOnly !== isReadonly) textarea.readOnly = isReadonly
    if (textarea.required !== isRequired) textarea.required = isRequired
    setAttr(textarea, 'rows', rows)
    setAttr(textarea, 'aria-invalid', isInvalid ? 'true' : null)
    setAttr(textarea, 'minlength', minlength)
    setAttr(textarea, 'maxlength', maxlength)
    setAttr(textarea, 'aria-describedby', description || errorMessage ? helperId : null)

    const showClear = isClearable && !isDisabled && !isReadonly
    if (showClear) {
      if (!this._clearBtn) {
        const clearBtn = document.createElement('button')
        clearBtn.type = 'button'
        clearBtn.className = 'clear-button'
        clearBtn.setAttribute('aria-label', 'Clear textarea')
        clearBtn.tabIndex = -1
        clearBtn.appendChild(createXIcon())
        this._clearBtn = clearBtn
        if (this._controller) this._bindClearButton(clearBtn, this._controller.signal)
      }
      if (this._clearBtn.parentNode !== innerWrapper) innerWrapper.appendChild(this._clearBtn)
    } else if (this._clearBtn?.parentNode) {
      this._clearBtn.remove()
    }

    if (errorMessage || description) {
      if (!this._helperEl) {
        this._helperEl = document.createElement('div')
        this._helperEl.className = 'textarea-helper'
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
