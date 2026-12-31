import '@umstack/core/css/input'
import '@umstack/core/css/masked-input'
import { accessibilityAttributes, InputMaskController, maskedInputView } from '@umstack/core'
import type { InputMaskSource, MaskedInputOptions } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { InputMaskDefinition, InputMaskPreset, InputMaskSlot, InputMaskSource, InputMaskValue } from '@umstack/core'

function element<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

/** Text field with a mask. Emits `um-value-change` with `{ value, masked, complete }`. */
export class UmMaskedInput extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'mask', 'value', 'default-value', 'submit-value', 'incomplete-message', 'name', 'label',
    'description', 'error-message', 'placeholder', 'autocomplete', 'inputmode', 'required', 'disabled', 'readonly',
    'variant', 'color', 'size', 'radius', 'label-placement',
  ]
  private static _counter = 0
  private readonly _baseId = `um-masked-input-${++UmMaskedInput._counter}`
  private _built = false
  private _initialValue = ''
  private _currentValue: string | undefined
  private _maskSource: InputMaskSource | undefined
  private _controller: InputMaskController | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = element('div', 'input-wrapper masked-input-wrapper')
  private readonly _label = element('label', 'input-label')
  private readonly _field = element('div', 'input-field-wrapper')
  private readonly _inner = element('div', 'input-inner-wrapper')
  private readonly _input = element('input', 'input')
  private readonly _hiddenInput = element('input', '')
  private readonly _helper = element('div', 'input-helper')
  private readonly _helperText = element('span', '')

  connectedCallback() {
    if (!this._built) this._build()
    this._controller?.dispose()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
    this._render()
    this._controller = new InputMaskController(this._input, this._options(), {
      hiddenInput: this._hiddenInput,
      onValueChange: detail => {
        this.dispatchEvent(new CustomEvent('um-value-change', { detail, bubbles: true, composed: true }))
      },
    })
    if (this._currentValue !== undefined) this._controller.setValue(this._currentValue)
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    // A field moved to another place keeps what was typed.
    this._currentValue = this._controller?.value.value
    this._controller?.dispose()
    this._controller = undefined
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (!this._built || previous === next) return
    if (name === 'value') this._assign(next ?? '')
    this._render()
  }

  /** Raw value, without separators. */
  get value(): string {
    return this._controller?.value.value ?? this._currentValue ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
  }
  set value(value: string) {
    // User edits leave the attribute alone, so assigning its old text again must still take effect.
    this._assign(value)
    this.setAttribute('value', value)
  }

  /** The text shown in the field. */
  get maskedValue(): string { return this._controller?.value.masked ?? '' }
  /** Every slot of the mask is filled. */
  get complete(): boolean { return this._controller?.value.complete ?? false }

  /** Preset name, pattern, or definition. The `mask` attribute takes only the first two. */
  get mask(): InputMaskSource { return this._maskSource ?? this.getAttribute('mask') ?? '' }
  set mask(mask: InputMaskSource | undefined) {
    this._maskSource = mask
    if (this._built) this._render()
  }

  checkValidity() { return this._input.checkValidity() }
  reportValidity() { return this._input.reportValidity() }
  override focus(options?: FocusOptions) { this._input.focus(options) }

  private _assign(value: string) {
    if (this._controller) this._controller.setValue(value)
    else this._currentValue = value
  }

  private _options(): MaskedInputOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      mask: this.mask,
      defaultValue: text('default-value') ?? this._initialValue,
      submitValue: text('submit-value') === 'masked' ? 'masked' : 'raw',
      incompleteMessage: text('incomplete-message'),
      description: text('description'),
      errorMessage: text('error-message'),
      inputMode: text('inputmode') as MaskedInputOptions['inputMode'],
      i18n: getElementI18n(this),
    }
  }

  private _build() {
    const { _input: input, _hiddenInput: hiddenInput } = this
    this._built = true
    this._initialValue = this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
    // The attribute wins over `default-value` at the start, and a reset returns to `default-value`.
    this._currentValue ??= this.getAttribute('value') ?? undefined
    input.type = 'text'
    input.id = this._label.htmlFor = `${this._baseId}-input`
    for (const [name, value] of [['dir', 'ltr'], ['autocapitalize', 'none'], ['autocorrect', 'off'], ['spellcheck', 'false']] as const) {
      input.setAttribute(name, value)
    }
    hiddenInput.type = 'hidden'
    this._helper.id = `${this._baseId}-helper`
    this._helper.append(this._helperText)
    this._inner.append(input, hiddenInput)
    this._field.append(this._inner)
    this._root.append(this._field, this._helper)
    this.replaceChildren(this._root)
  }

  private _render() {
    const options = this._options()
    const { _root: root, _input: input, _hiddenInput: hiddenInput, _label: label } = this
    const view = maskedInputView(this._baseId, options, this.getAttribute('aria-describedby') ?? undefined)
    const [disabled, required] = [this.hasAttribute('disabled'), this.hasAttribute('required')]
    const placement = this.getAttribute('label-placement') || 'outside'
    for (const name of ['variant', 'color', 'size', 'radius']) setData(root, name, this.getAttribute(name))
    setData(root, 'labelPlacement', placement)
    setData(root, 'disabled', disabled ? 'true' : null)
    setData(root, 'required', required ? 'true' : null)
    setData(root, 'invalid', options.errorMessage ? 'true' : null)

    const labelText = this.getAttribute('label')
    if (label.textContent !== (labelText ?? '')) label.textContent = labelText
    const parent = placement === 'inside' ? this._field : root
    if (!labelText) label.remove()
    else if (parent.firstChild !== label) parent.prepend(label)

    setAttr(input, 'inputmode', view.inputMode)
    setAttr(input, 'autocomplete', this.getAttribute('autocomplete') ?? 'off')
    setAttr(input, 'placeholder', this.getAttribute('placeholder'))
    input.disabled = hiddenInput.disabled = disabled
    input.readOnly = this.hasAttribute('readonly')
    input.required = required
    setAttr(input, 'aria-label', this.getAttribute('aria-label'))
    setAttr(input, 'aria-labelledby', this.getAttribute('aria-labelledby'))
    setAttr(input, 'aria-describedby', view.describedBy ?? null)
    setAttr(input, 'aria-invalid', options.errorMessage ? 'true' : null)
    setAttr(hiddenInput, 'name', this.getAttribute('name'))

    this._helper.hidden = !view.helper
    this._helperText.className = options.errorMessage ? 'input-error' : 'input-description'
    if (this._helperText.textContent !== (view.helper ?? '')) this._helperText.textContent = view.helper ?? ''
    this._controller?.update(options)
  }
}
