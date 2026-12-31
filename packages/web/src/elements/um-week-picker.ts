import '@umstack/core/css/week-picker'
import { accessibilityAttributes, connectWeekPicker, syncWeekPicker, WeekPickerState } from '@umstack/core'
import type { DayOfWeek, ValidationBehavior, WeekPickerLabels, WeekPickerOptions } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { WeekPickerLabels }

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

interface WeekRowDom {
  tr: HTMLTableRowElement
  weekTh: HTMLTableCellElement
  weekButton: HTMLButtonElement
  days: { td: HTMLTableCellElement; button: HTMLButtonElement }[]
}

/** ISO 8601 week picker (`YYYY-Www`) with locale-ordered weekdays. Emits `um-value-change` with `{ value }`. */
export class UmWeekPicker extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'focused-value', 'default-focused-value',
    'min', 'max', 'unavailable-weeks', 'locale', 'today', 'first-day-of-week', 'fixed-weeks', 'clearable',
    'name', 'label', 'description', 'error-message', 'required', 'disabled', 'readonly', 'color', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-week-picker-${++UmWeekPicker._counter}`
  private _state: WeekPickerState | undefined
  private _initialValue = ''
  private _disconnect: (() => void) | undefined
  private _labelOverrides: Partial<WeekPickerLabels> | undefined
  private _stopI18n: (() => void) | undefined
  private _predicate: WeekPickerOptions['isWeekUnavailable']

  private readonly _root = el('div', 'week-picker')
  private readonly _label = el('span', 'week-picker-label')
  private readonly _header = el('div', 'week-picker-header')
  private readonly _prev = el('button', 'week-picker-nav')
  private readonly _title = el('div', 'week-picker-title')
  private readonly _next = el('button', 'week-picker-nav')
  private readonly _table = el('table', 'week-picker-grid')
  private readonly _weekHeaderTh = document.createElement('th')
  private readonly _weekdayHeaders: HTMLTableCellElement[] = []
  private readonly _tbody = document.createElement('tbody')
  private readonly _rows: WeekRowDom[] = []
  private readonly _footer = el('div', 'week-picker-footer')
  private readonly _summary = el('span', 'week-picker-summary')
  private readonly _clear = el('button', 'week-picker-clear')
  private readonly _helper = el('div', 'week-picker-helper')
  private readonly _desc = el('p', 'week-picker-description')
  private readonly _error = el('p', 'week-picker-error')
  private readonly _status = el('p', 'week-picker-status')
  private readonly _hidden = el('input', 'week-picker-value')
  private readonly _proxy = el('input', 'week-picker-proxy')

  connectedCallback() {
    if (!this._state) {
      this._initialValue = this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
      this._state = new WeekPickerState(this._baseId, this._options())
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectWeekPicker(this._root, this._state, {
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

  get labels(): Partial<WeekPickerLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<WeekPickerLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  get isWeekUnavailable() { return this._predicate }
  set isWeekUnavailable(fn: WeekPickerOptions['isWeekUnavailable']) {
    this._predicate = fn
    this._render()
  }

  checkValidity() { return this._proxy.checkValidity() }
  reportValidity() { return this._proxy.reportValidity() }
  override focus(options?: FocusOptions) { this._root.querySelector<HTMLButtonElement>('[data-week-date][tabindex="0"]')?.focus(options) }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): WeekPickerOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    return {
      defaultValue: attr('default-value') ?? this._initialValue,
      defaultFocusedValue: attr('default-focused-value') ?? attr('focused-value'),
      min: attr('min'),
      max: attr('max'),
      unavailableWeeks: parseJsonStrings(this.getAttribute('unavailable-weeks')),
      isWeekUnavailable: this._predicate,
      locale: attr('locale'),
      today: attr('today'),
      firstDayOfWeek: attr('first-day-of-week') as DayOfWeek | undefined,
      fixedWeeks: this.hasAttribute('fixed-weeks'),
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
    this._prev.dataset.weekNav = '-1'
    this._next.dataset.weekNav = '1'
    this._prev.textContent = '‹'
    this._next.textContent = '›'
    this._title.setAttribute('aria-live', 'polite')
    this._title.setAttribute('aria-atomic', 'true')
    this._header.append(this._prev, this._title, this._next)

    this._table.setAttribute('role', 'grid')
    const headRow = this._table.createTHead().insertRow()
    this._weekHeaderTh.scope = 'col'
    this._weekHeaderTh.className = 'week-picker-week-col'
    headRow.append(this._weekHeaderTh)
    for (let i = 0; i < 7; i++) {
      const th = document.createElement('th')
      th.scope = 'col'
      headRow.append(th)
      this._weekdayHeaders.push(th)
    }
    this._table.append(this._tbody)

    this._clear.dataset.weekClear = ''
    this._footer.append(this._summary, this._clear)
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

  private _ensureRows(count: number) {
    while (this._rows.length < count) {
      const tr = this._tbody.insertRow()
      const weekTh = document.createElement('th')
      weekTh.scope = 'row'
      weekTh.className = 'week-picker-week-col'
      const weekButton = el('button', 'week-picker-week-btn')
      weekButton.type = 'button'
      weekButton.tabIndex = -1
      weekTh.append(weekButton)
      tr.append(weekTh)
      const days: { td: HTMLTableCellElement; button: HTMLButtonElement }[] = []
      for (let i = 0; i < 7; i++) {
        const td = tr.insertCell()
        const button = el('button', 'week-picker-day')
        button.type = 'button'
        td.append(button)
        days.push({ td, button })
      }
      this._rows.push({ tr, weekTh, weekButton, days })
    }
    while (this._rows.length > count) {
      this._rows.pop()!.tr.remove()
    }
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

    setAttr(this._prev, 'aria-label', view.previousMonthLabel)
    setAttr(this._next, 'aria-label', view.nextMonthLabel)
    this._prev.disabled = view.previousDisabled
    this._next.disabled = view.nextDisabled
    if (this._title.textContent !== view.title) this._title.textContent = view.title

    setAttr(this._table, 'aria-label', view.title)
    setAttr(this._table, 'aria-readonly', options.readOnly ? 'true' : null)
    if (this._weekHeaderTh.textContent !== view.weekHeader) this._weekHeaderTh.textContent = view.weekHeader
    for (let i = 0; i < 7; i++) {
      const th = this._weekdayHeaders[i]!
      const wd = view.weekdays[i]!
      if (th.abbr !== wd.long) th.abbr = wd.long
      if (th.textContent !== wd.short) th.textContent = wd.short
    }

    this._ensureRows(view.rows.length)
    for (let r = 0; r < view.rows.length; r++) {
      const rowData = view.rows[r]!
      const rowDom = this._rows[r]!
      rowDom.weekButton.dataset.weekRow = rowData.week
      if (rowDom.weekButton.textContent !== rowData.weekText) rowDom.weekButton.textContent = rowData.weekText
      setAttr(rowDom.weekButton, 'aria-label', rowData.weekLabel)
      rowDom.weekButton.disabled = rowData.disabled
      setAttr(rowDom.weekButton, 'aria-disabled', rowData.disabled || rowData.unavailable ? 'true' : null)
      setData(rowDom.weekButton, 'selected', rowData.selected ? 'true' : null)
      setData(rowDom.weekButton, 'unavailable', rowData.unavailable ? 'true' : null)

      for (let d = 0; d < 7; d++) {
        const day = rowData.days[d]!
        const { td, button } = rowDom.days[d]!
        setAttr(td, 'aria-selected', String(day.selected))
        button.dataset.weekDate = day.date
        button.dataset.week = day.week
        if (button.textContent !== day.text) button.textContent = day.text
        setAttr(button, 'aria-label', day.label)
        setAttr(button, 'tabindex', day.focused && !day.disabled ? '0' : '-1')
        button.disabled = day.disabled
        setAttr(button, 'aria-disabled', day.disabled || day.unavailable ? 'true' : null)
        setAttr(button, 'aria-current', day.today ? 'date' : null)
        setData(button, 'selected', day.selected ? 'true' : null)
        setData(button, 'today', day.today ? 'true' : null)
        setData(button, 'outside', day.outside ? 'true' : null)
        setData(button, 'unavailable', day.unavailable ? 'true' : null)
      }
    }

    this._summary.textContent = view.summary
    this._clear.textContent = view.clearLabel
    this._clear.hidden = !view.canClear
    this._footer.hidden = !view.summary && !view.canClear

    this._desc.textContent = options.description ?? ''
    this._desc.hidden = !options.description
    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status

    setAttr(this._hidden, 'name', this.getAttribute('name'))
    this._hidden.disabled = disabled
    this._proxy.disabled = disabled
    this._proxy.required = view.behavior === 'native' && !!options.required && !options.readOnly
    syncWeekPicker(this._root, view)
  }
}
