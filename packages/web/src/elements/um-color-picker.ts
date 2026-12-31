import '@umstack/core/css/color-picker'
import { accessibilityAttributes, ColorPickerState, connectColorPicker, syncColorPicker } from '@umstack/core'
import type { ColorPickerLabels, ColorPickerOptions, ColorPickerView, ColorSwatch, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { ColorPickerLabels, ColorSwatch }

function element<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

/** Reads the JSON `swatches` attribute, dropping entries that are not a color string or `{ value, label? }`. */
function readSwatches(source: string | null): (string | ColorSwatch)[] {
  if (!source) return []
  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch {
    return []
  }
  if (!Array.isArray(parsed)) return []
  return parsed.filter((item): item is string | ColorSwatch =>
    typeof item === 'string' || (typeof item === 'object' && item !== null && typeof (item as ColorSwatch).value === 'string'))
}

/** Form field for a color. Emits `um-value-change` with `{ value }`. */
export class UmColorPicker extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'alpha', 'swatches', 'name', 'placeholder', 'label', 'description',
    'error-message', 'required', 'disabled', 'readonly', 'variant', 'size', 'radius', 'full-width', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-color-picker-${++UmColorPicker._counter}`
  private _state: ColorPickerState | undefined
  private _initialValue = ''
  private _disconnect: (() => void) | undefined
  private _stopI18n: (() => void) | undefined
  private _swatchList: readonly (string | ColorSwatch)[] | undefined
  private _labelOverrides: Partial<ColorPickerLabels> | undefined

  private readonly _root = element('div', 'color-picker')
  private readonly _label = element('label', 'color-picker-label')
  private readonly _well = element('span', 'color-picker-well')
  private readonly _native = element('input', 'color-picker-native')
  private readonly _input = element('input', 'color-picker-input')
  private readonly _opacity = element('label', 'color-picker-opacity')
  private readonly _opacityName = element('span', '')
  private readonly _range = element('input', 'color-picker-range')
  private readonly _opacityValue = element('span', 'color-picker-opacity-value')
  private readonly _swatchGroup = element('div', 'color-picker-swatches')
  private readonly _hiddenInput = element('input', 'color-picker-value')
  private readonly _help = element('p', 'color-picker-description')
  private readonly _error = element('p', 'color-picker-error')
  private readonly _status = element('p', 'color-picker-status')

  connectedCallback() {
    if (!this._state) {
      this._initialValue = this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
      this._state = new ColorPickerState(this._baseId, { ...this._options(), defaultValue: this._initialValue })
      this._build()
    }
    this._disconnect?.()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
    this._render()
    this._disconnect = connectColorPicker(this._root, this._state, {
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

  /** Canonical hex color, or an empty string when no valid color is chosen. */
  get value(): string {
    return this._state?.value ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
  }
  set value(value: string) {
    // User edits leave the attribute alone, so assigning its old text again must still take effect.
    this._state?.setValue(value)
    this.setAttribute('value', value)
    this._render()
  }

  get swatches(): readonly (string | ColorSwatch)[] { return this._swatchList ?? readSwatches(this.getAttribute('swatches')) }
  set swatches(swatches: readonly (string | ColorSwatch)[] | undefined) {
    this._swatchList = swatches
    this._render()
  }

  /** Translated strings for the parts the component names itself. */
  get labels(): Partial<ColorPickerLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<ColorPickerLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  checkValidity() { return this._input.checkValidity() }
  reportValidity() { return this._input.reportValidity() }
  override focus(options?: FocusOptions) { this._input.focus(options) }

  private _options(): ColorPickerOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      defaultValue: text('default-value') ?? this._initialValue,
      alpha: this.hasAttribute('alpha'),
      swatches: this.swatches,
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
    const { _baseId: baseId, _root: root, _label: label, _well: well, _native: native, _input: input, _range: range, _swatchGroup: swatchGroup } = this
    root.setAttribute('role', 'group')
    label.id = `${baseId}-label`
    label.htmlFor = input.id = `${baseId}-input`
    native.type = 'color'
    input.type = 'text'
    for (const [name, value] of [['dir', 'ltr'], ['autocomplete', 'off'], ['autocapitalize', 'none'], ['spellcheck', 'false']] as const) {
      input.setAttribute(name, value)
    }
    range.type = 'range'
    range.min = '0'
    range.max = '100'
    this._opacityValue.setAttribute('aria-hidden', 'true')
    swatchGroup.setAttribute('role', 'group')
    this._hiddenInput.type = 'hidden'
    this._help.id = `${baseId}-description`
    this._error.id = `${baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')
    const field = element('div', 'color-picker-field')
    well.append(native)
    field.append(well, input)
    this._opacity.append(this._opacityName, range, this._opacityValue)
    root.append(label, field, this._opacity, swatchGroup, this._hiddenInput, this._help, this._error, this._status)
    this.replaceChildren(root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const { _root: root, _native: native, _input: input, _range: range, _hiddenInput: hiddenInput } = this
    setData(root, 'variant', this.getAttribute('variant') || 'flat')
    setData(root, 'size', this.getAttribute('size') || 'md')
    setData(root, 'radius', this.getAttribute('radius'))
    setData(root, 'fullWidth', this.hasAttribute('full-width') ? 'true' : null)
    setData(root, 'disabled', options.disabled ? 'true' : null)
    setData(root, 'required', options.required ? 'true' : null)
    setData(root, 'invalid', view.error ? 'true' : null)
    setAttr(root, 'aria-label', view.groupLabel ?? null)
    setAttr(root, 'aria-labelledby', view.groupLabelledby ?? null)

    this._fill(this._label, options.label)
    setData(this._well, 'empty', view.paint ? null : 'true')
    this._well.style.setProperty('--color-picker-value', view.paint ?? '')
    setAttr(native, 'aria-label', view.nativeLabel)
    native.disabled = view.locked

    setAttr(input, 'placeholder', this.getAttribute('placeholder'))
    input.disabled = !!options.disabled
    input.readOnly = !!options.readOnly
    input.required = view.behavior === 'native' && !!options.required
    setAttr(input, 'aria-required', view.behavior === 'aria' && options.required ? 'true' : null)
    setAttr(input, 'aria-label', view.inputLabel ?? null)
    setAttr(input, 'aria-labelledby', options.ariaLabelledby ?? null)
    setAttr(input, 'aria-describedby', view.describedBy ?? null)
    setAttr(input, 'aria-invalid', view.error ? 'true' : null)

    this._opacity.hidden = !options.alpha
    this._opacity.style.setProperty('--color-picker-opaque', view.paint ? view.nativeValue : '')
    this._opacityName.textContent = view.labels.opacity
    this._opacityValue.textContent = view.opacityText
    range.disabled = view.opacityLocked
    setAttr(range, 'aria-valuetext', view.opacityText)

    this._renderSwatches(view)
    setAttr(hiddenInput, 'name', this.getAttribute('name'))
    hiddenInput.disabled = !!options.disabled
    this._fill(this._help, options.description)
    this._fill(this._error, view.error)
    // Rewriting identical text could make a screen reader repeat it.
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    syncColorPicker(root, view)
  }

  private _fill(node: HTMLElement, text = '') {
    if (node.textContent !== text) node.textContent = text
    node.hidden = !text
  }

  private _renderSwatches(view: ColorPickerView) {
    const group = this._swatchGroup
    group.hidden = !view.swatches.length
    setAttr(group, 'aria-label', view.labels.swatches)
    // Reuse buttons by value so the pressed one keeps focus.
    const existing = new Map([...group.querySelectorAll<HTMLButtonElement>('button')].map(button => [button.dataset.colorValue, button]))
    const buttons = view.swatches.map(swatch => {
      let button = existing.get(swatch.value)
      if (!button) {
        button = element('button', 'color-picker-swatch')
        button.type = 'button'
        button.dataset.colorValue = swatch.value
        button.style.setProperty('--color-picker-value', swatch.value)
      }
      setAttr(button, 'aria-label', swatch.label)
      setAttr(button, 'aria-pressed', String(swatch.selected))
      button.disabled = view.locked
      return button
    })
    if (buttons.length !== group.children.length || buttons.some((button, index) => group.children[index] !== button)) {
      group.replaceChildren(...buttons)
    }
  }
}
