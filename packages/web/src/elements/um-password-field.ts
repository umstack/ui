import '@umstack/core/css/password-field'
import { accessibilityAttributes, connectPasswordField, PasswordFieldState, syncPasswordField } from '@umstack/core'
import type {
  PasswordFieldLabels,
  PasswordFieldOptions,
  PasswordPurpose,
  PasswordRule,
  ValidationBehavior,
} from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { PasswordFieldLabels, PasswordPurpose, PasswordRule }

function el<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

/** Password field with visibility toggle, proper autocomplete, paste allowed, and verifiable rules. */
export class UmPasswordField extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'purpose', 'autocomplete', 'minlength', 'maxlength',
    'name', 'placeholder', 'label', 'description', 'error-message', 'required', 'disabled', 'readonly',
    'variant', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-password-field-${++UmPasswordField._counter}`
  private _state: PasswordFieldState | undefined
  private _initialValue: string | undefined
  private _defaultProp: string | undefined
  private _disconnect: (() => void) | undefined
  private _rulesProp: readonly PasswordRule[] | undefined
  private _labelOverrides: Partial<PasswordFieldLabels> | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('div', 'password-field')
  private readonly _label = el('label', 'password-field-label')
  private readonly _box = el('div', 'password-field-box')
  private readonly _input = el('input', 'password-field-input')
  private readonly _toggle = el('button', 'password-field-toggle')
  private readonly _rulesList = el('ul', 'password-field-rules')
  private readonly _helper = el('div', 'password-field-helper')
  private readonly _help = el('p', 'password-field-description')
  private readonly _error = el('p', 'password-field-error')
  private readonly _status = el('p', 'password-field-status')

  connectedCallback() {
    if (!this._state) {
      this._initialValue ??= this.getAttribute('value') ?? undefined
      this._state = new PasswordFieldState(this._baseId, this._options())
      if (this._initialValue !== undefined) this._state.setValue(this._initialValue)
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectPasswordField(this._root, this._state, {
      // The event crosses the whole page, so it only says that something changed. Read `value` from the element.
      onValueChange: () => this._emit('um-value-change', {}),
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

  get value(): string { return this._state?.value ?? this._initialValue ?? this.getAttribute('value') ?? '' }
  /** Never written to the `value` attribute: a password must not be readable in the page source. */
  set value(val: string) {
    if (this._state) this._state.setValue(val)
    else this._initialValue = val
    this._render()
  }

  get defaultValue(): string | undefined { return this._defaultProp ?? this.getAttribute('default-value') ?? undefined }
  /** Like `value`, never written to an attribute. */
  set defaultValue(val: string | undefined) {
    this._defaultProp = val
    this._render()
  }

  get rules(): readonly PasswordRule[] { return this._rulesProp ?? [] }
  set rules(value: readonly PasswordRule[] | undefined) {
    this._rulesProp = value
    this._render()
  }

  get labels(): Partial<PasswordFieldLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<PasswordFieldLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  checkValidity() { return this._input.checkValidity() }
  reportValidity() { return this._input.reportValidity() }
  override focus(options?: FocusOptions) { this._input.focus(options) }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): PasswordFieldOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    const num = (name: string) => {
      const raw = text(name)
      const parsed = raw !== undefined && raw !== '' ? Number(raw) : undefined
      return parsed !== undefined && Number.isFinite(parsed) ? parsed : undefined
    }
    return {
      defaultValue: this.defaultValue ?? this._initialValue,
      purpose: text('purpose') as PasswordPurpose | undefined,
      autocomplete: text('autocomplete'),
      rules: this._rulesProp,
      minLength: num('minlength'),
      maxLength: num('maxlength'),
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
    this._input.setAttribute('autocapitalize', 'none')
    this._input.setAttribute('spellcheck', 'false')
    this._toggle.type = 'button'
    this._toggle.setAttribute('aria-controls', this._input.id)
    this._rulesList.id = `${this._baseId}-rules`
    this._help.id = `${this._baseId}-description`
    this._error.id = `${this._baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')
    this._box.append(this._input, this._toggle)
    this._helper.append(this._help, this._error)
    this._root.append(this._label, this._box, this._rulesList, this._helper, this._status)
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

    this._input.type = view.inputType
    setAttr(this._input, 'name', this.getAttribute('name'))
    setAttr(this._input, 'autocomplete', view.autocomplete)
    setAttr(this._input, 'placeholder', this.getAttribute('placeholder'))
    this._input.disabled = disabled
    this._input.readOnly = !!options.readOnly
    this._input.required = view.behavior === 'native' && !!options.required
    setAttr(this._input, 'aria-required', view.behavior === 'aria' && options.required ? 'true' : null)
    setAttr(this._input, 'aria-label', view.inputLabel ?? null)
    setAttr(this._input, 'aria-labelledby', options.ariaLabelledby ?? null)
    setAttr(this._input, 'aria-describedby', view.describedBy ?? null)
    setAttr(this._input, 'aria-invalid', view.error ? 'true' : null)

    this._toggle.disabled = disabled
    this._toggle.setAttribute('aria-label', view.toggleLabel)
    this._toggle.textContent = view.toggleLabel

    this._rulesList.hidden = view.rules.length === 0
    if (view.rules.length > 0) {
      this._rulesList.setAttribute('aria-label', view.rulesHeading)
      const fragment = document.createDocumentFragment()
      for (const rule of view.rules) {
        const li = el('li', 'password-field-rule')
        li.dataset.met = rule.met ? 'true' : 'false'
        const mark = el('span', 'password-field-rule-mark')
        mark.setAttribute('aria-hidden', 'true')
        mark.textContent = rule.met ? '✓' : '•'
        const sr = el('span', 'password-field-sr-only')
        sr.textContent = `${rule.stateText}: `
        const txt = document.createElement('span')
        txt.textContent = rule.label
        li.append(mark, sr, txt)
        fragment.append(li)
      }
      this._rulesList.replaceChildren(fragment)
    }

    this._help.textContent = options.description ?? ''
    this._help.hidden = !options.description
    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status

    syncPasswordField(this._root, view)
  }
}
