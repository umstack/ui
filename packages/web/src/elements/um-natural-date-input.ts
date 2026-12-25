import '@umstack/core/css/natural-date-input'
import {
  accessibilityAttributes,
  connectNaturalDateInput,
  NaturalDateInputState,
  syncNaturalDateInput,
} from '@umstack/core'
import type {
  NaturalDateInputLabels,
  NaturalDateInputOptions,
  ValidationBehavior,
} from '@umstack/core'
import { createXIcon } from '../icons.js'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { NaturalDateInputLabels }

function element<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

/** Natural-language date field. Emits `um-value-change` with `{ value }` (ISO `YYYY-MM-DD`) when accepted. */
export class UmNaturalDateInput extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'locale', 'reference-date', 'prefer-future',
    'min', 'max', 'unavailable-dates', 'clearable', 'name', 'placeholder', 'label', 'description',
    'error-message', 'required', 'disabled', 'readonly', 'variant', 'color', 'size', 'radius',
    'full-width', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-natural-date-input-${++UmNaturalDateInput._counter}`
  private _state: NaturalDateInputState | undefined
  private _initialValue = ''
  private _disconnect: (() => void) | undefined
  private _stopI18n: (() => void) | undefined
  private _labelOverrides: Partial<NaturalDateInputLabels> | undefined
  private _predicate: NaturalDateInputOptions['isDateUnavailable']

  private readonly _root = element('div', 'natural-date-input')
  private readonly _label = element('label', 'natural-date-input-label')
  private readonly _frame = element('div', 'natural-date-input-frame')
  private readonly _input = element('input', 'natural-date-input-field')
  private readonly _clear = element('button', 'natural-date-input-clear')
  private readonly _preview = element('div', 'natural-date-input-preview')
  private readonly _previewBody = element('div', 'natural-date-input-preview-body')
  private readonly _previewText = element('span', 'natural-date-input-preview-text')
  private readonly _previewMeta = element('span', 'natural-date-input-preview-meta')
  private readonly _previewIso = element('code', 'natural-date-input-preview-iso')
  private readonly _previewHint = element('span', 'natural-date-input-preview-hint')
  private readonly _accept = element('button', 'natural-date-input-accept')
  private readonly _helper = element('div', 'natural-date-input-helper')
  private readonly _help = element('p', 'natural-date-input-description')
  private readonly _error = element('p', 'natural-date-input-error')
  private readonly _status = element('p', 'natural-date-input-status')
  private readonly _hidden = element('input', 'natural-date-input-value')

  connectedCallback() {
    if (!this._state) {
      this._initialValue = this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
      this._state = new NaturalDateInputState(this._baseId, this._options())
      this._build()
    }
    this._disconnect?.()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
    this._render()
    this._disconnect = connectNaturalDateInput(this._root, this._state, {
      onValueChange: value => this._emit('um-value-change', { value }),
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

  get value(): string {
    return this._state?.value ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
  }
  set value(value: string) {
    this._state?.setValue(value)
    this.setAttribute('value', value)
    this._render()
  }

  get labels(): Partial<NaturalDateInputLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<NaturalDateInputLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  get isDateUnavailable(): NaturalDateInputOptions['isDateUnavailable'] { return this._predicate }
  set isDateUnavailable(value: NaturalDateInputOptions['isDateUnavailable']) {
    this._predicate = value
    this._render()
  }

  checkValidity() { return this._input.checkValidity() }
  reportValidity() { return this._input.reportValidity() }
  override focus(options?: FocusOptions) { this._input.focus(options) }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): NaturalDateInputOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    let unavailableDates: string[] | undefined
    const rawUnavailable = text('unavailable-dates')
    if (rawUnavailable) {
      try {
        const parsed = JSON.parse(rawUnavailable)
        if (Array.isArray(parsed)) unavailableDates = parsed.filter((item): item is string => typeof item === 'string')
      } catch {
        unavailableDates = rawUnavailable.split(/[\s,]+/).filter(Boolean)
      }
    }
    const i18n = getElementI18n(this)
    return {
      defaultValue: text('default-value') ?? this._initialValue,
      locale: text('locale') || i18n.locale,
      i18n,
      referenceDate: text('reference-date') || undefined,
      preferFuture: this.hasAttribute('prefer-future'),
      min: text('min'),
      max: text('max'),
      unavailableDates,
      isDateUnavailable: this._predicate,
      clearable: this.hasAttribute('clearable'),
      labels: this._labelOverrides,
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
    const { _baseId: baseId, _input: input } = this
    this._label.htmlFor = input.id = `${baseId}-input`
    input.type = 'text'
    input.autocomplete = 'off'
    this._clear.type = 'button'
    this._clear.dataset.naturalDateClear = 'true'
    this._clear.append(createXIcon())
    this._preview.id = `${baseId}-preview`
    this._previewMeta.append(this._previewIso, this._previewHint)
    this._previewBody.append(this._previewText, this._previewMeta)
    this._accept.type = 'button'
    this._accept.dataset.naturalDateAccept = 'true'
    this._preview.append(this._previewBody, this._accept)
    this._help.id = `${baseId}-description`
    this._error.id = `${baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._helper.append(this._help, this._error)
    this._status.setAttribute('role', 'status')
    this._hidden.type = 'hidden'
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const { _root: root, _input: input } = this
    const disabled = !!options.disabled

    setData(root, 'variant', this.getAttribute('variant') || 'flat')
    setData(root, 'color', this.getAttribute('color') || 'default')
    setData(root, 'size', this.getAttribute('size') || 'md')
    setData(root, 'radius', this.getAttribute('radius'))
    setData(root, 'fullWidth', this.getAttribute('full-width') !== 'false' ? 'true' : null)
    setData(root, 'disabled', disabled ? 'true' : null)
    setData(root, 'required', options.required ? 'true' : null)
    setData(root, 'invalid', view.error ? 'true' : null)

    if (this._label.textContent !== (options.label ?? '')) this._label.textContent = options.label ?? ''
    this._arrange(this._frame, [input, view.showClear && this._clear])
    this._arrange(root, [
      !!options.label && this._label,
      this._frame,
      !!view.pending && this._preview,
      this._helper,
      this._status,
      this._hidden,
    ])

    setAttr(input, 'placeholder', this.getAttribute('placeholder'))
    input.disabled = disabled
    input.readOnly = !!options.readOnly
    input.required = view.behavior === 'native' && !!options.required
    setAttr(input, 'aria-required', view.behavior === 'aria' && options.required ? 'true' : null)
    setAttr(input, 'aria-label', view.inputLabel ?? null)
    setAttr(input, 'aria-labelledby', options.ariaLabelledby ?? null)
    setAttr(input, 'aria-describedby', view.describedBy ?? null)
    setAttr(input, 'aria-invalid', view.error ? 'true' : null)

    setAttr(this._clear, 'aria-label', view.clearLabel)
    this._clear.disabled = view.locked

    if (view.pending) {
      setData(this._preview, 'invalid', view.pending.canAccept ? null : 'true')
      if (this._previewText.textContent !== view.pending.label) this._previewText.textContent = view.pending.label
      if (this._previewIso.textContent !== view.pending.iso) this._previewIso.textContent = view.pending.iso
      const metaHint = view.pending.problem || view.hint
      if (this._previewHint.textContent !== metaHint) this._previewHint.textContent = metaHint
      if (this._accept.textContent !== view.acceptLabel) this._accept.textContent = view.acceptLabel
      this._accept.disabled = !view.pending.canAccept
    }

    this._fill(this._help, options.description)
    this._fill(this._error, view.error)
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    setAttr(this._hidden, 'name', this.getAttribute('name'))
    this._hidden.disabled = disabled
    syncNaturalDateInput(root, view)
  }

  private _arrange(parent: HTMLElement, nodes: (HTMLElement | false)[]) {
    const wanted = nodes.filter(node => node !== false)
    for (const child of [...parent.children]) if (!wanted.includes(child as HTMLElement)) child.remove()
    wanted.forEach((node, index) => {
      if (parent.children[index] !== node) parent.insertBefore(node, parent.children[index] ?? null)
    })
  }

  private _fill(node: HTMLElement, text = '') {
    if (node.textContent !== text) node.textContent = text
    node.hidden = !text
  }
}
