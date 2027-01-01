import '@umstack/core/css/ukrainian-name-field'
import { accessibilityAttributes, connectUkrainianNameField, syncUkrainianNameField, UkrainianNameFieldState } from '@umstack/core'
import type {
  UkrainianNameFieldLabels,
  UkrainianNameFieldOptions,
  UkrainianNameValue,
  ValidationBehavior,
} from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { UkrainianNameFieldLabels, UkrainianNameValue }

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

/** Structured Ukrainian full name field (surname, first name, optional patronymic) with paste splitting. */
export class UmUkrainianNameField extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'name',
    'label', 'description', 'error-message', 'required', 'disabled', 'readonly', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-uk-name-${++UmUkrainianNameField._counter}`
  private _state: UkrainianNameFieldState | undefined
  private _disconnect: (() => void) | undefined
  /** The value from before the element entered the page. A reset returns to it unless there is a default. */
  private _initial: Readonly<Partial<UkrainianNameValue>> | undefined
  private _defaultProp: Partial<UkrainianNameValue> | undefined
  private _labelOverrides: Partial<UkrainianNameFieldLabels> | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('fieldset', 'uk-name-field')
  private readonly _legend = el('legend', 'uk-name-label')
  private readonly _desc = el('p', 'uk-name-description')
  private readonly _parts = el('div', 'uk-name-parts')
  private readonly _error = el('p', 'uk-name-error')
  private readonly _notice = el('div', 'uk-name-notice')
  private readonly _status = el('p', 'uk-name-status')
  private readonly _undo = el('button', 'uk-name-undo')

  connectedCallback() {
    if (!this._state) {
      this._initial ??= parseJson<Partial<UkrainianNameValue>>(this.getAttribute('value'))
      this._state = new UkrainianNameFieldState(this._baseId, this._options())
      if (this._initial) this._state.setValue(this._initial)
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectUkrainianNameField(this._root, this._state, {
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
    if (name === 'value') this._state.setValue(parseJson<Partial<UkrainianNameValue>>(next) ?? {})
    this._render()
  }

  get value(): UkrainianNameValue {
    return this._state?.value ?? { surname: '', firstName: '', patronymic: '', ...this._initial ?? parseJson<Partial<UkrainianNameValue>>(this.getAttribute('value')) }
  }
  set value(val: Partial<UkrainianNameValue>) {
    if (this._state) this._state.setValue(val)
    else this._initial = val
    this._render()
  }

  get defaultValue(): Partial<UkrainianNameValue> | undefined {
    return this._defaultProp ?? parseJson<Partial<UkrainianNameValue>>(this.getAttribute('default-value'))
  }
  set defaultValue(val: Partial<UkrainianNameValue> | undefined) {
    this._defaultProp = val
    this._render()
  }

  get labels(): Partial<UkrainianNameFieldLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<UkrainianNameFieldLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): UkrainianNameFieldOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      defaultValue: this.defaultValue ?? this._initial,
      name: text('name'),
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
    this._legend.id = `${this._baseId}-label`
    this._desc.id = `${this._baseId}-description`
    this._error.id = `${this._baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')
    for (const key of ['surname', 'firstName', 'patronymic'] as const) {
      const wrap = el('div', 'uk-name-part')
      const lbl = el('label', 'uk-name-part-label')
      const txt = document.createElement('span')
      const hint = el('span', 'uk-name-part-hint')
      lbl.append(txt, hint)
      const inp = el('input', 'uk-name-input')
      inp.type = 'text'
      inp.dataset.namePart = key
      wrap.append(lbl, inp)
      this._parts.append(wrap)
    }
    this._undo.type = 'button'
    this._notice.append(this._status)
    this._root.append(this._legend, this._desc, this._parts, this._error, this._notice)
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
    setData(this._root, 'required', options.required ? 'true' : null)
    setData(this._root, 'invalid', view.error ? 'true' : null)
    setAttr(this._root, 'aria-label', view.groupLabel ?? null)
    setAttr(this._root, 'aria-labelledby', view.groupLabelledby ?? null)
    setAttr(this._root, 'aria-describedby', view.describedBy ?? null)

    this._legend.textContent = options.label ?? ''
    this._legend.hidden = !options.label
    this._desc.textContent = options.description ?? ''
    this._desc.hidden = !options.description

    view.parts.forEach((part, idx) => {
      const wrap = this._parts.children[idx] as HTMLElement
      const lbl = wrap.querySelector<HTMLLabelElement>('.uk-name-part-label')!
      const txt = lbl.firstElementChild as HTMLElement
      const hint = lbl.querySelector<HTMLElement>('.uk-name-part-hint')!
      const inp = wrap.querySelector<HTMLInputElement>('.uk-name-input')!
      lbl.htmlFor = inp.id = part.id
      txt.textContent = part.label
      hint.textContent = part.hint ?? ''
      hint.hidden = !part.hint
      inp.name = part.name
      inp.setAttribute('autocomplete', part.autocomplete)
      inp.disabled = disabled
      inp.readOnly = !!options.readOnly
      inp.required = view.behavior === 'native' && part.required
      setAttr(inp, 'aria-required', view.behavior === 'aria' && part.required ? 'true' : null)
      setAttr(inp, 'aria-invalid', part.invalid ? 'true' : null)
      setAttr(inp, 'aria-describedby', part.describedBy ?? null)
    })

    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    this._undo.textContent = view.undoLabel
    if (!view.canUndo) this._undo.remove()
    else if (!this._undo.isConnected) this._notice.append(this._undo)
    syncUkrainianNameField(this._root, view)
  }
}
