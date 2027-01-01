import '@umstack/core/css/consent-field'
import { accessibilityAttributes, connectConsentField, ConsentFieldState, syncConsentField } from '@umstack/core'
import type { ConsentFieldLabels, ConsentFieldOptions, ConsentRecord, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { ConsentFieldLabels, ConsentRecord }

function el<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

/** Consent field that submits text version and SHA-256 hash when agreed. Never ticked in advance. */
export class UmConsentField extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'text', 'version', 'name', 'version-name', 'hash-name', 'value',
    'description', 'error-message', 'required', 'disabled', 'readonly', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-consent-field-${++UmConsentField._counter}`
  private _state: ConsentFieldState | undefined
  private _disconnect: (() => void) | undefined
  private _labelOverrides: Partial<ConsentFieldLabels> | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('div', 'consent-field')
  private readonly _row = el('label', 'consent-field-row')
  private readonly _input = el('input', 'consent-field-input')
  private readonly _body = el('span', 'consent-field-body')
  private readonly _text = el('span', 'consent-field-text')
  private readonly _meta = el('span', 'consent-field-meta')
  private readonly _desc = el('p', 'consent-field-description')
  private readonly _error = el('p', 'consent-field-error')
  private readonly _status = el('p', 'consent-field-status')
  private readonly _hiddenVersion = el('input', 'consent-field-version')
  private readonly _hiddenHash = el('input', 'consent-field-hash')

  connectedCallback() {
    if (!this._state) {
      this._state = new ConsentFieldState(this._baseId, this._options())
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectConsentField(this._root, this._state, {
      onConsentChange: record => this._emit('um-consent-change', record),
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

  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (!this._state || previous === next) return
    this._render()
  }

  get record(): ConsentRecord {
    return this._state?.record ?? { agreed: false, version: this.getAttribute('version') ?? '', hash: '' }
  }

  get labels(): Partial<ConsentFieldLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<ConsentFieldLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): ConsentFieldOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      text: text('text') ?? '',
      version: text('version') ?? '',
      name: text('name'),
      versionName: text('version-name'),
      hashName: text('hash-name'),
      value: text('value'),
      required: this.getAttribute('required') !== 'false',
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      labels: this._labelOverrides,
      i18n: getElementI18n(this),
      ariaLabel: text('aria-label'),
      ariaLabelledby: text('aria-labelledby'),
      ariaDescribedby: text('aria-describedby'),
      description: text('description'),
      errorMessage: text('error-message'),
      validationBehavior: text('validation-behavior') as ValidationBehavior | undefined,
    }
  }

  private _build() {
    this._input.type = 'checkbox'
    this._row.htmlFor = this._input.id = `${this._baseId}-input`
    this._text.id = `${this._baseId}-text`
    this._meta.id = `${this._baseId}-meta`
    this._desc.id = `${this._baseId}-description`
    this._error.id = `${this._baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')
    this._hiddenVersion.type = this._hiddenHash.type = 'hidden'
    this._body.append(this._text, this._meta)
    this._row.append(this._input, this._body)
    this._root.append(this._row, this._desc, this._error, this._status, this._hiddenVersion, this._hiddenHash)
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
    setData(this._root, 'invalid', view.error ? 'true' : null)

    this._input.name = view.checkboxName
    this._input.value = view.checkboxValue
    this._input.disabled = disabled
    this._input.required = view.behavior === 'native' && view.required
    setAttr(this._input, 'aria-required', view.behavior === 'aria' && view.required ? 'true' : null)
    setAttr(this._input, 'aria-label', view.inputLabel ?? null)
    setAttr(this._input, 'aria-labelledby', view.labelledBy)
    setAttr(this._input, 'aria-describedby', view.describedBy ?? null)
    setAttr(this._input, 'aria-invalid', view.error ? 'true' : null)

    this._text.textContent = view.text
    this._meta.textContent = `${view.versionLabel} · SHA-256: ${view.hash.slice(0, 12)}…`

    this._desc.textContent = options.description ?? ''
    this._desc.hidden = !options.description
    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status

    const submitMeta = view.agreed && !disabled
    this._hiddenVersion.disabled = !submitMeta
    this._hiddenVersion.name = view.versionName
    this._hiddenVersion.value = view.version
    this._hiddenHash.disabled = !submitMeta
    this._hiddenHash.name = view.hashName
    this._hiddenHash.value = view.hash

    syncConsentField(this._root, view)
  }
}
