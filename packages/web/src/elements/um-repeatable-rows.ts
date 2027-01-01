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
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { RepeatableField, RepeatableRowsLabels, RepeatableRowValues, RepeatableRowView }

/**
 * Fills `content` with a row's own controls. It runs after every change and gets the same element for the same row:
 * build the controls while `content` is empty, and update them afterwards. Put the attributes of
 * `repeatableControl(row, name)` on each control.
 */
export type RepeatableRowRenderer = (row: RepeatableRowView, content: HTMLElement) => void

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
  /** The value from before the element entered the page. A reset returns to it unless there is a default. */
  private _initial: readonly RepeatableRowValues[] | undefined
  private _fieldsProp: readonly RepeatableField[] | undefined
  private _defaultProp: readonly RepeatableRowValues[] | undefined
  private _labelOverrides: Partial<RepeatableRowsLabels> | undefined
  private _renderRowFn: RepeatableRowRenderer | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('fieldset', 'repeatable-rows')
  private readonly _legend = el('legend', 'repeatable-rows-label')
  private readonly _desc = el('p', 'repeatable-rows-description')
  private readonly _list = el('div', 'repeatable-rows-list')
  private readonly _limit = el('p', 'repeatable-rows-limit')
  private readonly _addBtn = el('button', 'repeatable-rows-add')
  private readonly _error = el('p', 'repeatable-rows-error')
  private readonly _status = el('p', 'repeatable-rows-status')
  private readonly _sentinel = el('input', 'repeatable-rows-sentinel')

  connectedCallback() {
    if (!this._state) {
      this._initial ??= parseJson<RepeatableRowValues[]>(this.getAttribute('value'))
      this._state = new RepeatableRowsState(this._baseId, this._options())
      if (this._initial) this._state.setValues(this._initial)
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectRepeatableRows(this._root, this._state, {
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
    return this._state?.values ?? [...this._initial ?? parseJson<RepeatableRowValues[]>(this.getAttribute('value')) ?? []]
  }
  set value(rows: readonly RepeatableRowValues[]) {
    if (this._state) this._state.setValues(rows)
    else this._initial = rows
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

  get renderRow(): RepeatableRowRenderer | undefined { return this._renderRowFn }
  set renderRow(render: RepeatableRowRenderer | undefined) {
    if (render === this._renderRowFn) return
    this._renderRowFn = render
    for (const content of this._list.querySelectorAll<HTMLElement>('.repeatable-row-fields')) {
      delete content.dataset.fields
      content.replaceChildren()
    }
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
      defaultValue: this.defaultValue ?? this._initial,
      name: text('name'),
      minRows: num('min-rows'),
      maxRows: num('max-rows'),
      allowDuplicate: this.getAttribute('allow-duplicate') !== 'false',
      allowReorder: this.getAttribute('allow-reorder') !== 'false',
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
    this._addBtn.type = 'button'
    this._addBtn.dataset.repeatableAction = 'add'
    this._sentinel.type = 'text'
    this._sentinel.tabIndex = -1
    this._sentinel.setAttribute('aria-hidden', 'true')
    this._root.append(this._legend, this._desc, this._list, this._limit, this._addBtn, this._error, this._status, this._sentinel)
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

    this._limit.textContent = view.limitText
    this._limit.hidden = !view.limitText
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
    title.id = row.labelId
    rowEl.setAttribute('role', 'group')
    rowEl.setAttribute('aria-labelledby', row.labelId)
    const actions = el('div', 'repeatable-row-actions')
    for (const action of ['up', 'down', 'duplicate', 'remove'] as const) {
      const btn = el('button', 'repeatable-row-btn')
      btn.type = 'button'
      btn.dataset.repeatableAction = action
      actions.append(btn)
    }
    header.append(title, actions)
    const fieldsWrap = el('div', 'repeatable-row-fields')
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

    const setBtn = (action: string, text: string, enabled: boolean, ariaLabel: string, visible: boolean) => {
      const btn = rowEl.querySelector<HTMLButtonElement>(`[data-repeatable-action="${action}"]`)!
      btn.dataset.rowIndex = String(row.index)
      if (btn.textContent !== text) btn.textContent = text
      btn.disabled = !enabled
      btn.setAttribute('aria-label', ariaLabel)
      btn.hidden = !visible
    }
    setBtn('up', '↑', row.canMoveUp, row.moveUpLabel, allowReorder)
    setBtn('down', '↓', row.canMoveDown, row.moveDownLabel, allowReorder)
    setBtn('duplicate', row.duplicateText, row.canDuplicate, row.duplicateLabel, allowDuplicate)
    setBtn('remove', row.removeText, row.canRemove, row.removeLabel, true)

    const content = rowEl.querySelector<HTMLElement>('.repeatable-row-fields')!
    if (this._renderRowFn) this._renderRowFn(row, content)
    else this._renderFields(content, row, disabled, readOnly)
  }

  private _renderFields(content: HTMLElement, row: RepeatableRowView, disabled: boolean, readOnly: boolean) {
    const shape = JSON.stringify(row.fields.map(field => [field.fieldName, field.type === 'select']))
    if (content.dataset.fields !== shape) {
      content.dataset.fields = shape
      content.replaceChildren(...row.fields.map(field => {
        const wrap = el('div', 'repeatable-field')
        const label = el('label', 'repeatable-field-label')
        const control = el(field.type === 'select' ? 'select' : 'input', 'repeatable-field-control')
        label.htmlFor = control.id = field.id
        control.dataset.fieldName = field.fieldName
        const hidden = el('input', 'repeatable-field-hidden')
        hidden.type = 'hidden'
        const error = el('span', 'repeatable-field-error')
        error.id = `${field.id}-error`
        wrap.append(label, control, hidden, error)
        return wrap
      }))
    }

    row.fields.forEach((field, index) => {
      const wrap = content.children[index]!
      const label = wrap.querySelector('.repeatable-field-label')!
      const control = wrap.querySelector<HTMLInputElement | HTMLSelectElement>('.repeatable-field-control')!
      const hidden = wrap.querySelector<HTMLInputElement>('.repeatable-field-hidden')!
      const error = wrap.querySelector<HTMLElement>('.repeatable-field-error')!
      if (label.textContent !== field.label) label.textContent = field.label
      control.dataset.rowIndex = String(row.index)
      control.name = field.name
      control.required = field.required
      setAttr(control, 'aria-required', field.ariaRequired ? 'true' : null)
      setAttr(control, 'aria-invalid', field.error ? 'true' : null)
      setAttr(control, 'aria-describedby', field.describedBy ?? null)
      error.textContent = field.error
      error.hidden = !field.error
      if (control instanceof HTMLInputElement) {
        if (control.getAttribute('type') !== field.type) control.type = field.type
        for (const name of ['placeholder', 'autocomplete', 'min', 'max', 'step'] as const) setAttr(control, name, field[name] ?? null)
        control.disabled = disabled
        control.readOnly = readOnly
      } else {
        const options = [...control.options]
        const same = options.length === field.options.length
          && field.options.every((option, position) => options[position]!.value === option.value && options[position]!.text === option.label)
        if (!same) control.replaceChildren(...field.options.map(option => new Option(option.label, option.value)))
        control.disabled = disabled || readOnly
      }
      // A disabled select is left out of the form, and a native select has no read-only state.
      const submitted = field.type === 'select' && readOnly && !disabled
      hidden.disabled = !submitted
      setAttr(hidden, 'name', submitted ? field.name : null)
      hidden.value = submitted ? field.value : ''
    })
  }
}
