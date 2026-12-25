import '@umstack/core/css/repeatable-rows'
import { accessibilityAttributes, connectRepeatableRows, RepeatableRowsState, syncRepeatableRows } from '@umstack/core'
import type {
  RepeatableField,
  RepeatableRowsLabels,
  RepeatableRowsOptions,
  RepeatableRowValues,
  RepeatableRowView,
  ValidationBehavior,
} from '@umstack/core'
import { setAttr, setData } from './dom.js'

export type { RepeatableField, RepeatableRowsLabels, RepeatableRowValues }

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

/** Repeatable field rows with add, copy, remove, reorder, focus management, and indexed FormData names. */
export class UmRepeatableRows extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'name', 'fields', 'value', 'default-value', 'min-rows', 'max-rows',
    'allow-duplicate', 'allow-reorder', 'label', 'description', 'error-message', 'required', 'disabled',
    'readonly', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-repeatable-rows-${++UmRepeatableRows._counter}`
  private _state: RepeatableRowsState | undefined
  private _disconnect: (() => void) | undefined
  private _fieldsProp: readonly RepeatableField[] | undefined
  private _defaultProp: readonly RepeatableRowValues[] | undefined
  private _labelOverrides: Partial<RepeatableRowsLabels> | undefined

  private readonly _root = el('fieldset', 'repeatable-rows')
  private readonly _legend = el('legend', 'repeatable-rows-label')
  private readonly _desc = el('p', 'repeatable-rows-description')
  private readonly _list = el('div', 'repeatable-rows-list')
  private readonly _addBtn = el('button', 'repeatable-rows-add')
  private readonly _error = el('p', 'repeatable-rows-error')
  private readonly _status = el('p', 'repeatable-rows-status')
  private readonly _sentinel = el('input', 'repeatable-rows-sentinel')

  connectedCallback() {
    if (!this._state) {
      this._state = new RepeatableRowsState(this._baseId, this._options())
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectRepeatableRows(this._root, this._state, {
      onValueChange: value => this._emit('um-value-change', { value }),
      render: () => this._render(),
    })
  }

  disconnectedCallback() {
    this._disconnect?.()
    this._disconnect = undefined
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (!this._state || previous === next) return
    if (name === 'value') this._state.setValues(parseJson<RepeatableRowValues[]>(next) ?? [])
    this._render()
  }

  get fields(): readonly RepeatableField[] {
    return this._fieldsProp ?? parseJson<RepeatableField[]>(this.getAttribute('fields')) ?? []
  }
  set fields(value: readonly RepeatableField[]) {
    this._fieldsProp = value
    this._render()
  }

  get value(): RepeatableRowValues[] {
    return this._state?.values ?? parseJson<RepeatableRowValues[]>(this.getAttribute('value')) ?? []
  }
  set value(rows: readonly RepeatableRowValues[]) {
    this._state?.setValues(rows)
    this._render()
  }

  get defaultValue(): readonly RepeatableRowValues[] | undefined {
    return this._defaultProp ?? parseJson<RepeatableRowValues[]>(this.getAttribute('default-value'))
  }
  set defaultValue(rows: readonly RepeatableRowValues[] | undefined) {
    this._defaultProp = rows
    this._render()
  }

  get labels(): Partial<RepeatableRowsLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<RepeatableRowsLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): RepeatableRowsOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    const num = (name: string) => {
      const raw = text(name)
      const parsed = raw !== undefined && raw !== '' ? Number(raw) : undefined
      return parsed !== undefined && Number.isFinite(parsed) ? parsed : undefined
    }
    return {
      fields: this.fields,
      defaultValue: this.defaultValue ?? parseJson<RepeatableRowValues[]>(this.getAttribute('value')),
      name: text('name'),
      minRows: num('min-rows'),
      maxRows: num('max-rows'),
      allowDuplicate: this.getAttribute('allow-duplicate') !== 'false',
      allowReorder: this.getAttribute('allow-reorder') !== 'false',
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
    this._legend.id = `${this._baseId}-label`
    this._desc.id = `${this._baseId}-description`
    this._error.id = `${this._baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')
    this._addBtn.type = 'button'
    this._addBtn.dataset.repeatableAction = 'add'
    this._sentinel.type = 'text'
    this._sentinel.tabIndex = -1
    this._sentinel.setAttribute('aria-hidden', 'true')
    this._root.append(this._legend, this._desc, this._list, this._addBtn, this._error, this._status, this._sentinel)
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const disabled = !!options.disabled
    const readOnly = !!options.readOnly

    setData(this._root, 'disabled', disabled ? 'true' : null)
    setData(this._root, 'readonly', readOnly ? 'true' : null)
    setData(this._root, 'required', options.required ? 'true' : null)
    setData(this._root, 'invalid', view.error ? 'true' : null)
    setAttr(this._root, 'aria-label', view.groupLabel ?? null)
    setAttr(this._root, 'aria-labelledby', view.groupLabelledby ?? null)
    setAttr(this._root, 'aria-describedby', view.describedBy ?? null)

    this._legend.textContent = options.label ?? ''
    this._legend.hidden = !options.label
    this._desc.textContent = options.description ?? ''
    this._desc.hidden = !options.description

    this._renderRows(view.rows, disabled, readOnly, options.allowDuplicate !== false, options.allowReorder !== false, view.emptyText)

    this._addBtn.textContent = view.addLabel
    this._addBtn.disabled = !view.canAdd
    this._addBtn.hidden = readOnly

    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    this._sentinel.disabled = disabled

    syncRepeatableRows(this._root, view)
  }

  private _renderRows(
    rows: RepeatableRowView[],
    disabled: boolean,
    readOnly: boolean,
    allowDuplicate: boolean,
    allowReorder: boolean,
    emptyText: string,
  ) {
    if (rows.length === 0) {
      const empty = el('p', 'repeatable-rows-empty')
      empty.textContent = emptyText
      this._list.replaceChildren(empty)
      return
    }

    const existingByKey = new Map<string, HTMLElement>()
    for (const child of [...this._list.children]) {
      const key = (child as HTMLElement).dataset.rowKey
      if (key) existingByKey.set(key, child as HTMLElement)
      else child.remove()
    }
    const wantedKeys = new Set(rows.map(r => r.key))
    for (const [key, node] of existingByKey) {
      if (!wantedKeys.has(key)) node.remove()
    }

    rows.forEach((row, index) => {
      let rowEl = existingByKey.get(row.key)
      if (!rowEl) {
        rowEl = this._createRowEl(row)
      }
      this._patchRowEl(rowEl, row, disabled, readOnly, allowDuplicate, allowReorder)
      if (this._list.children[index] !== rowEl) {
        this._list.insertBefore(rowEl, this._list.children[index] ?? null)
      }
    })
  }

  private _createRowEl(row: RepeatableRowView): HTMLElement {
    const rowEl = el('div', 'repeatable-row')
    rowEl.dataset.rowKey = row.key
    const header = el('div', 'repeatable-row-header')
    const title = el('span', 'repeatable-row-title')
    const actions = el('div', 'repeatable-row-actions')
    for (const action of ['up', 'down', 'duplicate', 'remove'] as const) {
      const btn = el('button', 'repeatable-row-btn')
      btn.type = 'button'
      btn.dataset.repeatableAction = action
      btn.textContent = action === 'up' ? '↑' : action === 'down' ? '↓' : action === 'duplicate' ? 'Copy' : 'Remove'
      actions.append(btn)
    }
    header.append(title, actions)
    const fieldsWrap = el('div', 'repeatable-row-fields')
    for (const field of row.fields) {
      const wrap = el('div', 'repeatable-field')
      const lbl = el('label', 'repeatable-field-label')
      lbl.htmlFor = field.id
      lbl.textContent = field.label
      const control = field.type === 'select' ? el('select', 'repeatable-field-control') : el('input', 'repeatable-field-control')
      control.id = field.id
      control.dataset.fieldName = field.fieldName
      if (control instanceof HTMLInputElement) {
        control.type = field.type
        if (field.placeholder) control.placeholder = field.placeholder
        if (field.autocomplete) control.setAttribute('autocomplete', field.autocomplete)
        if (field.min !== undefined) control.min = field.min
        if (field.max !== undefined) control.max = field.max
        if (field.step !== undefined) control.step = field.step
      } else {
        for (const opt of field.options) control.append(new Option(opt.label, opt.value))
      }
      wrap.append(lbl, control)
      fieldsWrap.append(wrap)
    }
    rowEl.append(header, fieldsWrap)
    return rowEl
  }

  private _patchRowEl(
    rowEl: HTMLElement,
    row: RepeatableRowView,
    disabled: boolean,
    readOnly: boolean,
    allowDuplicate: boolean,
    allowReorder: boolean,
  ) {
    rowEl.dataset.rowIndex = String(row.index)
    const title = rowEl.querySelector<HTMLElement>('.repeatable-row-title')!
    if (title.textContent !== row.label) title.textContent = row.label
    const actions = rowEl.querySelector<HTMLElement>('.repeatable-row-actions')!
    actions.hidden = readOnly

    const setBtn = (action: string, enabled: boolean, ariaLabel: string, visible = true) => {
      const btn = rowEl.querySelector<HTMLButtonElement>(`[data-repeatable-action="${action}"]`)!
      btn.dataset.rowIndex = String(row.index)
      btn.disabled = !enabled
      btn.setAttribute('aria-label', ariaLabel)
      btn.hidden = !visible
    }
    setBtn('up', row.canMoveUp, row.moveUpLabel, allowReorder)
    setBtn('down', row.canMoveDown, row.moveDownLabel, allowReorder)
    setBtn('duplicate', row.canDuplicate, row.duplicateLabel, allowDuplicate)
    setBtn('remove', row.canRemove, row.removeLabel, true)

    for (const field of row.fields) {
      const control = rowEl.querySelector<HTMLInputElement | HTMLSelectElement>(`[data-field-name="${field.fieldName}"]`)
      if (!control) continue
      control.dataset.rowIndex = String(row.index)
      control.name = field.name
      control.required = field.required && !disabled
      if (control instanceof HTMLInputElement) {
        control.disabled = disabled
        control.readOnly = readOnly
      } else {
        control.disabled = disabled || readOnly
      }
    }
  }
}
