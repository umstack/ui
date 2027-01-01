import '@umstack/core/css/slug-field'
import { accessibilityAttributes, connectSlugField, SlugFieldState, syncSlugField } from '@umstack/core'
import type { SlugFieldLabels, SlugFieldOptions, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { SlugFieldLabels }

function el<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

/** Web address slug field that derives from `source` until edited manually, with optional re-sync. */
export class UmSlugField extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'source', 'prefix', 'max-length', 'name',
    'placeholder', 'label', 'description', 'error-message', 'required', 'disabled', 'readonly',
    'variant', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-slug-field-${++UmSlugField._counter}`
  private _state: SlugFieldState | undefined
  private _initialValue: string | undefined
  private _disconnect: (() => void) | undefined
  private _labelOverrides: Partial<SlugFieldLabels> | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('div', 'slug-field')
  private readonly _label = el('label', 'slug-field-label')
  private readonly _box = el('div', 'slug-field-box')
  private readonly _prefix = el('span', 'slug-field-prefix')
  private readonly _input = el('input', 'slug-field-input')
  private readonly _followBtn = el('button', 'slug-field-follow')
  private readonly _helper = el('div', 'slug-field-helper')
  private readonly _help = el('p', 'slug-field-description')
  private readonly _error = el('p', 'slug-field-error')
  private readonly _status = el('p', 'slug-field-status')

  connectedCallback() {
    if (!this._state) {
      this._initialValue = this.getAttribute('value') ?? this.getAttribute('default-value') ?? undefined
      this._state = new SlugFieldState(this._baseId, this._options())
      if (this.hasAttribute('value')) this._state.setValue(this._initialValue ?? '')
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectSlugField(this._root, this._state, {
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
    if (name === 'value') this._state.setValue(next ?? '')
    this._render()
  }

  get value(): string { return this._state?.value ?? this.getAttribute('value') ?? '' }
  set value(val: string) {
    this._state?.setValue(val)
    this.setAttribute('value', val)
    this._render()
  }

  get labels(): Partial<SlugFieldLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<SlugFieldLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): SlugFieldOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    const maxRaw = text('max-length')
    const maxLength = maxRaw !== undefined && maxRaw !== '' ? Number(maxRaw) : undefined
    return {
      defaultValue: text('default-value') ?? this._initialValue,
      source: text('source'),
      prefix: text('prefix'),
      maxLength: maxLength !== undefined && Number.isFinite(maxLength) ? maxLength : undefined,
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
    this._prefix.id = `${this._baseId}-prefix`
    this._input.type = 'text'
    this._input.autocomplete = 'off'
    this._input.setAttribute('spellcheck', 'false')
    this._followBtn.type = 'button'
    this._help.id = `${this._baseId}-description`
    this._error.id = `${this._baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')
    this._box.append(this._prefix, this._input, this._followBtn)
    this._helper.append(this._help, this._error)
    this._root.append(this._label, this._box, this._helper, this._status)
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const disabled = !!options.disabled

    setData(this._root, 'variant', this.getAttribute('variant') || 'flat')
    setData(this._root, 'disabled', disabled ? 'true' : null)
    setData(this._root, 'required', options.required ? 'true' : null)
    setData(this._root, 'invalid', view.error ? 'true' : null)

    this._label.textContent = options.label ?? ''
    this._label.hidden = !options.label

    this._prefix.textContent = view.prefix
    this._prefix.hidden = !view.prefix

    setAttr(this._input, 'name', this.getAttribute('name'))
    setAttr(this._input, 'placeholder', this.getAttribute('placeholder'))
    this._input.disabled = disabled
    this._input.readOnly = !!options.readOnly
    this._input.required = view.behavior === 'native' && !!options.required
    setAttr(this._input, 'aria-required', view.behavior === 'aria' && options.required ? 'true' : null)
    setAttr(this._input, 'aria-label', view.inputLabel ?? null)
    setAttr(this._input, 'aria-labelledby', options.ariaLabelledby ?? null)
    setAttr(this._input, 'aria-describedby', view.describedBy ?? null)
    setAttr(this._input, 'aria-invalid', view.error ? 'true' : null)

    this._followBtn.textContent = view.followLabel
    this._followBtn.hidden = !view.canFollowAgain
    this._followBtn.disabled = disabled

    this._help.textContent = options.description ?? ''
    this._help.hidden = !options.description
    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    syncSlugField(this._root, view)
  }
}
