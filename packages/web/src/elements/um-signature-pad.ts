import '@umstack/core/css/signature-pad'
import { accessibilityAttributes, connectSignaturePad, SignaturePadState, syncSignaturePad } from '@umstack/core'
import type { SignaturePadLabels, SignaturePadOptions, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export { parseSignature, signatureToPng } from '@umstack/core'
export type { Signature, SignaturePadLabels, SignaturePngOptions } from '@umstack/core'

function element<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

function shape<Name extends keyof SVGElementTagNameMap>(name: Name, attributes: Record<string, string>) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name)
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value)
  return node
}

function action(name: 'undo' | 'clear') {
  const button = element('button', 'signature-pad-button')
  button.type = 'button'
  button.dataset.action = name
  return button
}

/** Form field for a drawn or typed signature. Emits `um-value-change` with `{ value }`, an SVG document or an empty string. */
export class UmSignaturePad extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'name', 'label', 'description', 'error-message',
    'required', 'disabled', 'readonly', 'variant', 'radius', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-signature-pad-${++UmSignaturePad._counter}`
  private _state: SignaturePadState | undefined
  private _initialValue = ''
  private _disconnect: (() => void) | undefined
  private _stopI18n: (() => void) | undefined
  private _labelOverrides: Partial<SignaturePadLabels> | undefined

  private readonly _root = element('div', 'signature-pad')
  private readonly _label = element('label', 'signature-pad-label')
  private readonly _surface = element('div', 'signature-pad-surface')
  private readonly _image = shape('svg', { class: 'signature-pad-image', viewBox: '0 0 480 160', role: 'img' })
  private readonly _ink = shape('path', { class: 'signature-pad-ink' })
  private readonly _name = shape('text', {
    class: 'signature-pad-name', x: '240', 'text-anchor': 'middle', 'font-family': 'Segoe Script, Snell Roundhand, cursive', fill: 'currentColor',
  })
  private readonly _hint = element('span', 'signature-pad-hint')
  private readonly _undo = action('undo')
  private readonly _clear = action('clear')
  private readonly _type = element('label', 'signature-pad-type')
  private readonly _input = element('input', 'signature-pad-input')
  private readonly _hiddenInput = element('input', 'signature-pad-value')
  private readonly _help = element('p', 'signature-pad-description')
  private readonly _error = element('p', 'signature-pad-error')
  private readonly _status = element('p', 'signature-pad-status')

  connectedCallback() {
    if (!this._state) {
      this._initialValue = this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
      this._state = new SignaturePadState(this._baseId, { ...this._options(), defaultValue: this._initialValue })
      this._build()
    }
    this._disconnect?.()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
    this._render()
    this._disconnect = connectSignaturePad(this._root, this._state, {
      onValueChange: value => {
        this.dispatchEvent(new CustomEvent('um-value-change', { detail: { value }, bubbles: true, composed: true }))
      },
      render: () => this._render(),
    })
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

  /** The signature as an SVG document, or an empty string. */
  get value(): string {
    return this._state?.value ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
  }
  set value(value: string) {
    // User edits leave the attribute alone, so assigning its old text again must still take effect.
    this._state?.setValue(value)
    this.setAttribute('value', value)
    this._render()
  }

  /** Translated strings for the parts the component names itself. */
  get labels(): Partial<SignaturePadLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<SignaturePadLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  checkValidity() { return this._input.checkValidity() }
  reportValidity() { return this._input.reportValidity() }
  override focus(options?: FocusOptions) { this._input.focus(options) }

  private _options(): SignaturePadOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      defaultValue: text('default-value') ?? this._initialValue,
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
    const { _baseId: baseId, _root: root, _label: label, _type: type, _input: input } = this
    root.setAttribute('role', 'group')
    label.id = `${baseId}-label`
    label.htmlFor = type.htmlFor = input.id = `${baseId}-input`
    const strokes = shape('g', {
      fill: 'none', stroke: 'currentColor', 'stroke-width': '3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    })
    strokes.append(this._ink, shape('path', { class: 'signature-pad-live' }))
    this._image.append(strokes, this._name)
    this._hint.setAttribute('aria-hidden', 'true')
    this._surface.append(this._image, this._hint)
    const actions = element('div', 'signature-pad-actions')
    actions.append(this._undo, this._clear)
    input.type = 'text'
    input.maxLength = 100
    for (const [name, value] of [['dir', 'auto'], ['autocomplete', 'name'], ['spellcheck', 'false']] as const) {
      input.setAttribute(name, value)
    }
    this._hiddenInput.type = 'hidden'
    this._help.id = `${baseId}-description`
    this._error.id = `${baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')
    root.append(label, this._surface, actions, type, input, this._hiddenInput, this._help, this._error, this._status)
    this.replaceChildren(root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const { _root: root, _input: input, _hiddenInput: hiddenInput } = this
    setData(root, 'variant', this.getAttribute('variant') || 'flat')
    setData(root, 'radius', this.getAttribute('radius'))
    setData(root, 'disabled', options.disabled ? 'true' : null)
    setData(root, 'readonly', options.readOnly ? 'true' : null)
    setData(root, 'required', options.required ? 'true' : null)
    setData(root, 'invalid', view.error ? 'true' : null)
    setAttr(root, 'aria-label', view.groupLabel ?? null)
    setAttr(root, 'aria-labelledby', view.groupLabelledby ?? null)

    this._fill(this._label, options.label)
    this._image.setAttribute('aria-label', view.imageLabel)
    this._ink.setAttribute('d', view.path)
    this._name.setAttribute('y', String(view.nameY))
    this._name.setAttribute('font-size', String(view.nameSize))
    this._name.textContent = view.name
    this._hint.textContent = view.labels.hint
    for (const [button, text, enabled] of [[this._undo, view.labels.undo, view.canUndo], [this._clear, view.labels.clear, view.canClear]] as const) {
      button.textContent = text
      button.disabled = view.locked
      setAttr(button, 'aria-disabled', enabled ? null : 'true')
    }

    this._type.textContent = view.labels.type
    input.disabled = !!options.disabled
    input.readOnly = !!options.readOnly
    input.required = view.behavior === 'native' && view.inputRequired
    setAttr(input, 'aria-required', view.behavior === 'aria' && view.inputRequired ? 'true' : null)
    setAttr(input, 'aria-describedby', view.describedBy ?? null)
    setAttr(input, 'aria-invalid', view.error ? 'true' : null)
    setAttr(hiddenInput, 'name', this.getAttribute('name'))
    hiddenInput.disabled = !!options.disabled
    this._fill(this._help, options.description)
    this._fill(this._error, view.error)
    // Rewriting identical text could make a screen reader repeat it.
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    syncSignaturePad(root, view)
  }

  private _fill(node: HTMLElement, text = '') {
    if (node.textContent !== text) node.textContent = text
    node.hidden = !text
  }
}
