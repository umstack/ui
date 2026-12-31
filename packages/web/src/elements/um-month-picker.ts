import '@umstack/core/css/month-picker'
import { accessibilityAttributes, connectMonthPicker, MonthPickerState, syncMonthPicker } from '@umstack/core'
import type { MonthPickerLabels, MonthPickerOptions, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { MonthPickerLabels }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string) {
  const node = document.createElement(tag)
  node.className = className
  return node
}

function parseJsonStrings(raw: string | null): string[] | undefined {
  if (!raw) return
  try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed.filter((item): item is string => typeof item === 'string')
  } catch { /* ignore invalid JSON */ }
  return
}

/** Month and year picker (`YYYY-MM`). Emits `um-value-change` with `{ value }` and `um-focus-change` with `{ value }`. */
export class UmMonthPicker extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'focused-value', 'default-focused-value',
    'min', 'max', 'unavailable-months', 'locale', 'today', 'clearable', 'name', 'label', 'description',
    'error-message', 'required', 'disabled', 'readonly', 'color', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-month-picker-${++UmMonthPicker._counter}`
  private _state: MonthPickerState | undefined
  private _initialValue = ''
  private _disconnect: (() => void) | undefined
  private _labelOverrides: Partial<MonthPickerLabels> | undefined
  private _stopI18n: (() => void) | undefined
  private _predicate: MonthPickerOptions['isMonthUnavailable']

  private readonly _root = el('div', 'month-picker')
  private readonly _label = el('span', 'month-picker-label')
  private readonly _header = el('div', 'month-picker-header')
  private readonly _prev = el('button', 'month-picker-nav')
  private readonly _year = el('input', 'month-picker-year')
  private readonly _next = el('button', 'month-picker-nav')
  private readonly _table = el('table', 'month-picker-grid')
  private readonly _cells: { td: HTMLTableCellElement; button: HTMLButtonElement }[] = []
  private readonly _footer = el('div', 'month-picker-footer')
  private readonly _clear = el('button', 'month-picker-clear')
  private readonly _helper = el('div', 'month-picker-helper')
  private readonly _desc = el('p', 'month-picker-description')
  private readonly _error = el('p', 'month-picker-error')
  private readonly _status = el('p', 'month-picker-status')
  private readonly _hidden = el('input', 'month-picker-value')
  private readonly _proxy = el('input', 'month-picker-proxy')

  connectedCallback() {
    if (!this._state) {
      this._initialValue = this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
      this._state = new MonthPickerState(this._baseId, this._options())
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectMonthPicker(this._root, this._state, {
      onValueChange: value => this._emit('um-value-change', { value }),
      onFocusChange: value => this._emit('um-focus-change', { value }),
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
    if (name === 'focused-value' && next) this._state.focus(next)
    this._render()
  }

  get value(): string { return this._state?.value ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? '' }
  set value(value: string) {
    this._state?.setValue(value)
    this.setAttribute('value', value)
    this._render()
  }

  get labels(): Partial<MonthPickerLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<MonthPickerLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  get isMonthUnavailable() { return this._predicate }
  set isMonthUnavailable(fn: MonthPickerOptions['isMonthUnavailable']) {
    this._predicate = fn
    this._render()
  }

  checkValidity() { return this._proxy.checkValidity() }
  reportValidity() { return this._proxy.reportValidity() }
  override focus(options?: FocusOptions) { this._root.querySelector<HTMLButtonElement>('[data-month][tabindex="0"]')?.focus(options) }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): MonthPickerOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    return {
      defaultValue: attr('default-value') ?? this._initialValue,
      defaultFocusedValue: attr('default-focused-value') ?? attr('focused-value'),
      min: attr('min'),
      max: attr('max'),
      unavailableMonths: parseJsonStrings(this.getAttribute('unavailable-months')),
      isMonthUnavailable: this._predicate,
      locale: attr('locale'),
      today: attr('today'),
      clearable: this.hasAttribute('clearable'),
      required: this.hasAttribute('required'),
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      label: attr('label'),
      ariaLabel: attr('aria-label'),
      ariaLabelledby: attr('aria-labelledby'),
      ariaDescribedby: attr('aria-describedby'),
      description: attr('description'),
      errorMessage: attr('error-message'),
      validationBehavior: attr('validation-behavior') as ValidationBehavior | undefined,
      labels: this._labelOverrides,
      i18n: getElementI18n(this),
    }
  }

  private _build() {
    this._root.setAttribute('role', 'group')
    this._prev.type = this._next.type = this._clear.type = 'button'
    this._prev.dataset.monthNav = '-1'
    this._next.dataset.monthNav = '1'
    this._prev.textContent = '‹'
    this._next.textContent = '›'
    this._year.type = 'number'
    this._header.append(this._prev, this._year, this._next)

    this._table.setAttribute('role', 'grid')
    const body = this._table.createTBody()
    for (let r = 0; r < 4; r++) {
      const tr = body.insertRow()
      for (let c = 0; c < 3; c++) {
        const td = tr.insertCell()
        const button = el('button', 'month-picker-cell')
        button.type = 'button'
        td.append(button)
        this._cells.push({ td, button })
      }
    }

    this._clear.dataset.monthClear = ''
    this._footer.append(this._clear)
    this._desc.id = `${this._baseId}-description`
    this._error.id = `${this._baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._helper.append(this._desc, this._error)
    this._status.setAttribute('role', 'status')
    this._hidden.type = 'hidden'
    this._proxy.type = 'text'
    this._proxy.tabIndex = -1
    this._proxy.setAttribute('aria-hidden', 'true')
    this._root.append(this._label, this._header, this._table, this._footer, this._helper, this._status, this._hidden, this._proxy)
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const disabled = !!options.disabled

    setData(this._root, 'color', this.getAttribute('color') || 'primary')
    setData(this._root, 'disabled', disabled ? 'true' : null)
    setData(this._root, 'invalid', view.error ? 'true' : null)
    setAttr(this._root, 'aria-label', view.groupLabel ?? null)
    setAttr(this._root, 'aria-labelledby', options.ariaLabelledby ?? null)
    setAttr(this._root, 'aria-describedby', view.describedBy ?? null)
    setAttr(this._root, 'aria-disabled', disabled ? 'true' : null)

    this._label.textContent = options.label ?? ''
    this._label.hidden = !options.label

    setAttr(this._prev, 'aria-label', view.previousYearLabel)
    setAttr(this._next, 'aria-label', view.nextYearLabel)
    this._prev.disabled = view.previousDisabled
    this._next.disabled = view.nextDisabled

    setAttr(this._year, 'aria-label', view.yearLabel)
    this._year.min = String(view.minYear)
    this._year.max = String(view.maxYear)
    this._year.disabled = disabled

    setAttr(this._table, 'aria-label', view.gridLabel)
    setAttr(this._table, 'aria-readonly', options.readOnly ? 'true' : null)

    let idx = 0
    for (const row of view.rows) {
      for (const cell of row) {
        const { td, button } = this._cells[idx++]!
        setAttr(td, 'aria-selected', String(cell.selected))
        button.dataset.month = cell.value
        if (button.textContent !== cell.text) button.textContent = cell.text
        setAttr(button, 'aria-label', cell.label)
        setAttr(button, 'tabindex', cell.focused && !cell.disabled ? '0' : '-1')
        button.disabled = cell.disabled
        setAttr(button, 'aria-disabled', cell.disabled || cell.unavailable ? 'true' : null)
        setAttr(button, 'aria-current', cell.current ? 'date' : null)
        setData(button, 'selected', cell.selected ? 'true' : null)
        setData(button, 'current', cell.current ? 'true' : null)
        setData(button, 'unavailable', cell.unavailable ? 'true' : null)
      }
    }

    this._clear.textContent = view.clearLabel
    this._footer.hidden = !view.canClear

    this._desc.textContent = options.description ?? ''
    this._desc.hidden = !options.description
    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status

    setAttr(this._hidden, 'name', this.getAttribute('name'))
    this._hidden.disabled = disabled
    this._proxy.disabled = disabled
    this._proxy.required = view.behavior === 'native' && !!options.required && !options.readOnly
    syncMonthPicker(this._root, view)
  }
}
