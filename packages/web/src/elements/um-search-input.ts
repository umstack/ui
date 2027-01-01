import '@umstack/core/css/input'
import '@umstack/core/css/search-input'
import { createXIcon } from '../icons.js'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

/** Native form-compatible search field. Emits immediate um-value-change and debounced um-search. */
export class UmSearchInput extends HTMLElement {
  private static _counter = 0
  static observedAttributes = [
    'id', 'variant', 'color', 'size', 'radius', 'label-placement', 'clearable', 'disable-animation',
    'name', 'form', 'value', 'default-value', 'debounce-ms', 'placeholder', 'label',
    'aria-label', 'aria-labelledby', 'clear-label', 'description', 'error-message',
    'disabled', 'readonly', 'required', 'minlength', 'maxlength', 'autocomplete',
  ]

  private readonly _baseId = `um-search-${UmSearchInput._counter++}`
  private _wrapper: HTMLDivElement | null = null
  private _field: HTMLDivElement | null = null
  private _inner: HTMLDivElement | null = null
  private _input: HTMLInputElement | null = null
  private _labelEl: HTMLLabelElement | null = null
  private _clear: HTMLButtonElement | null = null
  private _helperEl: HTMLDivElement | null = null
  private _helperTextEl: HTMLSpanElement | null = null
  private _value = ''
  private _initialValue = ''
  private _initialized = false
  private _composing = false
  private _timer: ReturnType<typeof setTimeout> | undefined
  private _pending: string | undefined
  private _controller: AbortController | undefined
  private _formController: AbortController | undefined
  private _stopI18n: (() => void) | undefined
  private _boundForm: HTMLFormElement | null = null

  get value() { return this._input?.value ?? this._value }
  set value(value: string) {
    this._cancel()
    this._value = value
    if (this._input) this._input.value = value
    this.setAttribute('value', value)
    this._syncFilled()
  }
  get defaultValue() { return this.getAttribute('default-value') ?? (this._initialized ? this._initialValue : this.getAttribute('value') ?? '') }
  set defaultValue(value: string) { this.setAttribute('default-value', value) }

  connectedCallback() {
    if (!this._initialized) {
      this._initialValue = this.getAttribute('value') ?? ''
      this._value = this.getAttribute('value') ?? this.defaultValue
      this._initialized = true
    }
    if (!this._wrapper) this._buildDom()
    this._bindEvents()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => {
      if (this._wrapper) this._patch()
    })
    this._patch()
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._cancel()
    this._composing = false
    this._controller?.abort()
    this._controller = undefined
    this._formController?.abort()
    this._formController = undefined
    this._boundForm = null
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (oldValue === newValue) return
    if (name === 'value') {
      this._cancel()
      this._value = newValue ?? ''
      if (this._input) this._input.value = this._value
      this._syncFilled()
      return
    }
    if (!this.isConnected) return
    if (name === 'disabled' || name === 'readonly' || name === 'debounce-ms') this._cancel()
    if (!this._wrapper) {
      this._buildDom()
      this._bindEvents()
    }
    this._patch()
  }

  private _cancel() {
    if (this._timer !== undefined) clearTimeout(this._timer)
    this._timer = undefined
    this._pending = undefined
  }

  private _search(value: string) {
    this._cancel()
    if (!this.isConnected || this.hasAttribute('disabled') || this.hasAttribute('readonly')) return
    this.dispatchEvent(new CustomEvent('um-search', { detail: { value }, bubbles: true, composed: true }))
  }

  private _schedule(value: string) {
    this._cancel()
    if (!this.isConnected || this.hasAttribute('disabled') || this.hasAttribute('readonly')) return
    const delay = this.hasAttribute('debounce-ms') ? Number(this.getAttribute('debounce-ms')) : 300
    if (!Number.isFinite(delay) || delay <= 0) { this._search(value); return }
    this._pending = value
    this._timer = setTimeout(() => this._search(value), delay)
  }

  private _change(value: string, shouldSearch = true) {
    if (!this.isConnected || this.hasAttribute('disabled') || this.hasAttribute('readonly')) {
      if (this._input) this._input.value = this._value
      return
    }
    this._value = value
    this._syncFilled()
    this.dispatchEvent(new CustomEvent('um-value-change', { detail: { value }, bubbles: true, composed: true }))
    if (shouldSearch && this._value === value) this._schedule(value)
  }

  private _syncFilled() {
    if (this._value) this._wrapper?.setAttribute('data-filled', 'true')
    else this._wrapper?.removeAttribute('data-filled')
    if (this._clear) {
      this._clear.disabled = !this._value
      this._clear.tabIndex = this._value ? 0 : -1
    }
  }

  private _buildDom() {
    const wrapper = document.createElement('div')
    wrapper.className = 'input-wrapper search-input-wrapper'

    const field = document.createElement('div')
    field.className = 'input-field-wrapper'

    const inner = document.createElement('div')
    inner.className = 'input-inner-wrapper'

    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    icon.classList.add('search-input-icon')
    icon.setAttribute('aria-hidden', 'true')
    icon.setAttribute('viewBox', '0 0 24 24')
    icon.setAttribute('fill', 'none')
    icon.setAttribute('stroke', 'currentColor')
    icon.setAttribute('stroke-width', '1.5')
    icon.setAttribute('stroke-linecap', 'round')
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
    circle.setAttribute('cx', '10.5'); circle.setAttribute('cy', '10.5'); circle.setAttribute('r', '7.5')
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', 'm16 16 5 5')
    icon.append(circle, path)
    inner.append(icon)

    const input = document.createElement('input')
    input.className = 'input search-input'
    input.type = 'search'
    input.defaultValue = this.defaultValue
    input.value = this._value
    inner.append(input)

    field.append(inner)
    wrapper.append(field)

    this._wrapper = wrapper
    this._field = field
    this._inner = inner
    this._input = input

    this.replaceChildren(wrapper)
  }

  private _bindEvents() {
    const input = this._input
    if (!input) return
    this._controller?.abort()
    const controller = new AbortController()
    this._controller = controller
    const { signal } = controller

    input.addEventListener('compositionstart', () => {
      this._composing = true
      this._cancel()
    }, { signal })
    input.addEventListener('compositionend', () => {
      if (!this._composing) return
      this._composing = false
      this._schedule(input.value)
    }, { signal })
    input.addEventListener('input', event => {
      this._change(input.value, !this._composing && !(event instanceof InputEvent && event.isComposing))
    }, { signal })
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !this._composing && !event.isComposing) this._search(this._pending ?? input.value)
    }, { signal })

    if (this._clear) this._bindClearButton(this._clear, signal)
    this._bindFormReset()
  }

  private _bindClearButton(clear: HTMLButtonElement, signal: AbortSignal) {
    clear.addEventListener('click', () => {
      const input = this._input
      if (!this.isConnected || !input || !this._value || this.hasAttribute('disabled') || this.hasAttribute('readonly')) return
      input.value = ''
      input.focus()
      this._change('')
      this.dispatchEvent(new CustomEvent('um-clear', { bubbles: true, composed: true }))
    }, { signal })
  }

  private _bindFormReset() {
    const input = this._input
    const form = input?.form ?? null
    if (form === this._boundForm && this._formController && !this._formController.signal.aborted) return
    this._formController?.abort()
    this._boundForm = form
    if (!form) { this._formController = undefined; return }
    this._formController = new AbortController()
    const { signal } = this._formController
    form.addEventListener('reset', event => {
      // Wait for later listeners, which may cancel, and for the browser's own reset.
      setTimeout(() => {
        if (signal.aborted || event.defaultPrevented || !this.isConnected) return
        this._cancel()
        this._value = this.defaultValue
        if (this._input) this._input.value = this._value
        this._syncFilled()
      })
    }, { signal })
  }

  private _patch() {
    const wrapper = this._wrapper!
    const field = this._field!
    const inner = this._inner!
    const input = this._input!

    const inputId = `${this.id || this._baseId}-field`
    const helperId = `${inputId}-helper`
    const labelText = this.getAttribute('label')
    const description = this.getAttribute('description')
    const errorMessage = this.getAttribute('error-message')
    const disabled = this.hasAttribute('disabled')
    const readOnly = this.hasAttribute('readonly')
    const labelPlacement = this.getAttribute('label-placement') ?? 'outside'
    const inside = labelPlacement === 'inside'

    setData(wrapper, 'variant', this.getAttribute('variant') ?? 'bordered')
    setData(wrapper, 'color', this.getAttribute('color') ?? 'default')
    setData(wrapper, 'size', this.getAttribute('size') ?? 'md')
    setData(wrapper, 'labelPlacement', labelPlacement)
    setData(wrapper, 'radius', this.getAttribute('radius') || null)
    setData(wrapper, 'disabled', disabled ? 'true' : null)
    setData(wrapper, 'required', this.hasAttribute('required') ? 'true' : null)
    setData(wrapper, 'invalid', errorMessage ? 'true' : null)
    setData(wrapper, 'disableAnimation', this.hasAttribute('disable-animation') ? 'true' : null)

    if (labelText) {
      if (!this._labelEl) {
        this._labelEl = document.createElement('label')
        this._labelEl.className = 'input-label'
      }
      if (this._labelEl.textContent !== labelText) this._labelEl.textContent = labelText
      if (this._labelEl.htmlFor !== inputId) this._labelEl.htmlFor = inputId
      if (inside) {
        if (this._labelEl.parentNode !== field || this._labelEl.nextSibling !== inner) {
          field.insertBefore(this._labelEl, inner)
        }
      } else if (this._labelEl.parentNode !== wrapper || this._labelEl.nextSibling !== field) {
        wrapper.insertBefore(this._labelEl, field)
      }
    } else if (this._labelEl?.parentNode) {
      this._labelEl.remove()
    }

    const i18n = getElementI18n(this)
    if (input.id !== inputId) input.id = inputId
    if (input.defaultValue !== this.defaultValue) input.defaultValue = this.defaultValue
    const placeholder = this.getAttribute('placeholder') ?? i18n.t('searchInput.placeholder', 'Search…')
    if (input.placeholder !== placeholder) input.placeholder = placeholder
    const autocomplete = (this.getAttribute('autocomplete') ?? 'off') as AutoFill
    if (input.autocomplete !== autocomplete) input.autocomplete = autocomplete
    if (input.disabled !== disabled) input.disabled = disabled
    if (input.readOnly !== readOnly) input.readOnly = readOnly
    const required = this.hasAttribute('required')
    if (input.required !== required) input.required = required
    for (const name of ['name', 'form', 'minlength', 'maxlength', 'aria-labelledby']) {
      setAttr(input, name, this.getAttribute(name))
    }
    const ariaLabel = this.getAttribute('aria-label') ?? (!labelText && !this.hasAttribute('aria-labelledby') ? i18n.t('searchInput.label', 'Search') : null)
    setAttr(input, 'aria-label', ariaLabel)
    setAttr(input, 'aria-invalid', errorMessage ? 'true' : null)
    setAttr(input, 'aria-describedby', description || errorMessage ? helperId : null)

    const showClear = this.getAttribute('clearable') !== 'false' && !disabled && !readOnly
    if (showClear) {
      if (!this._clear) {
        const clear = document.createElement('button')
        clear.className = 'search-input-clear'
        clear.type = 'button'
        const x = createXIcon()
        x.setAttribute('aria-hidden', 'true')
        clear.append(x)
        this._clear = clear
        if (this._controller) this._bindClearButton(clear, this._controller.signal)
      }
      const explicitTarget = labelText ?? this.getAttribute('aria-label')
      const defaultClear = explicitTarget
        ? i18n.t('searchInput.clear', 'Clear {label}', { label: explicitTarget })
        : i18n.t('searchInput.clearDefault', 'Clear search')
      setAttr(this._clear, 'aria-label', this.getAttribute('clear-label') ?? defaultClear)
      if (this._clear.parentNode !== inner) inner.append(this._clear)
    } else if (this._clear?.parentNode) {
      this._clear.remove()
    }

    if (description || errorMessage) {
      if (!this._helperEl) {
        this._helperEl = document.createElement('div')
        this._helperEl.className = 'input-helper'
        this._helperTextEl = document.createElement('span')
        this._helperEl.append(this._helperTextEl)
      }
      if (this._helperEl.id !== helperId) this._helperEl.id = helperId
      const nextClass = errorMessage ? 'input-error' : 'input-description'
      const nextText = errorMessage || description || ''
      if (this._helperTextEl!.className !== nextClass) this._helperTextEl!.className = nextClass
      if (this._helperTextEl!.textContent !== nextText) this._helperTextEl!.textContent = nextText
      if (this._helperEl.parentNode !== wrapper) wrapper.append(this._helperEl)
    } else if (this._helperEl?.parentNode) {
      this._helperEl.remove()
    }

    this._syncFilled()
    this._bindFormReset()
  }
}
