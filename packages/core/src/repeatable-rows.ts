import { mergeAriaIds } from './a11y.js'
import { connectEditSettling, focusAfterRender } from './field-edit.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import type { ValidationBehavior } from './types.js'

export type RepeatableFieldType = 'text' | 'email' | 'number' | 'tel' | 'url' | 'date' | 'select'

export interface RepeatableFieldOption {
  value: string
  label: string
}

export interface RepeatableField {
  name: string
  label: string
  type?: RepeatableFieldType
  options?: readonly RepeatableFieldOption[]
  placeholder?: string
  required?: boolean
  defaultValue?: string
  autocomplete?: string
  min?: string | number
  max?: string | number
  step?: string | number
}

export type RepeatableRowValues = Record<string, string>

export interface RepeatableRowsLabels {
  group: string
  rowLabel: string
  add: string
  /** Visible text of the copy button. `duplicate` is its accessible name and should contain it. */
  duplicateText: string
  duplicate: string
  /** Visible text of the remove button. `remove` is its accessible name and should contain it. */
  removeText: string
  remove: string
  moveUp: string
  moveDown: string
  empty: string
  /** `{label}` is the name of an empty required field. */
  fieldRequired: string
  /** Empty choice of a select without a value. */
  choose: string
  required: string
  minRows: string
  /** Shown when no further row can be added. */
  maxRows: string
  added: string
  duplicated: string
  removed: string
  moved: string
}

export interface RepeatableRowsOptions {
  fields: readonly RepeatableField[]
  value?: readonly RepeatableRowValues[]
  defaultValue?: readonly RepeatableRowValues[]
  name?: string
  minRows?: number
  maxRows?: number
  allowDuplicate?: boolean
  allowReorder?: boolean
  labels?: Partial<RepeatableRowsLabels>
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  label?: string
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  description?: string
  errorMessage?: string
  validationBehavior?: ValidationBehavior
}

export interface RepeatableFieldView {
  id: string
  name: string
  fieldName: string
  label: string
  type: RepeatableFieldType
  value: string
  options: readonly RepeatableFieldOption[]
  placeholder: string | undefined
  /** For the native `required` attribute. */
  required: boolean
  /** For `aria-required` when validation is ARIA-only. */
  ariaRequired: boolean
  /** Empty when there is nothing to report. */
  error: string
  describedBy: string | undefined
  autocomplete: string | undefined
  min: string | undefined
  max: string | undefined
  step: string | undefined
}

export interface RepeatableRowView {
  key: string
  index: number
  label: string
  /** Id of the element with `label`, which names the group. */
  labelId: string
  /** Every value of the row, also those that `fields` does not describe. For rows with their own content. */
  values: Readonly<RepeatableRowValues>
  /** Form name of a control in this row, such as `team[0].name`. */
  controlName(fieldName: string): string
  fields: RepeatableFieldView[]
  canRemove: boolean
  canDuplicate: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  duplicateText: string
  duplicateLabel: string
  removeText: string
  removeLabel: string
  moveUpLabel: string
  moveDownLabel: string
}

export interface RepeatableRowsView {
  rows: RepeatableRowView[]
  canAdd: boolean
  addLabel: string
  emptyText: string
  /** Why no row can be added. Empty while one can. */
  limitText: string
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  status: string
}

export interface RepeatableRowsResult {
  changed: boolean
  value: RepeatableRowValues[]
  focus?: RepeatableRowsFocus
}

/** Where the focus goes once the owner has accepted the change and the rows are rendered. */
export type RepeatableRowsFocus =
  | { kind: 'field'; rowKey: string }
  | { kind: 'action'; rowKey: string; action: 'up' | 'down' }
  | { kind: 'add' }

/** Attributes that connect a control inside a row's own content to the shared state. */
export interface RepeatableControlAttributes {
  id: string
  name: string
  'data-row-index': number
  'data-field-name': string
}

const repeatableRowsLabels = /* @__PURE__ */ labelTable<RepeatableRowsLabels>(({ t }) => ({
  group: t('repeatableRows.group', 'Repeatable rows'),
  rowLabel: t('repeatableRows.rowLabel', 'Row {index}'),
  add: t('repeatableRows.add', 'Add row'),
  duplicateText: t('repeatableRows.duplicateText', 'Copy'),
  duplicate: t('repeatableRows.duplicate', 'Copy row {index}'),
  removeText: t('repeatableRows.removeText', 'Remove'),
  remove: t('repeatableRows.remove', 'Remove row {index}'),
  moveUp: t('repeatableRows.moveUp', 'Move row {index} up'),
  moveDown: t('repeatableRows.moveDown', 'Move row {index} down'),
  empty: t('repeatableRows.empty', 'No rows yet.'),
  fieldRequired: t('repeatableRows.fieldRequired', 'Fill in {label}.'),
  choose: t('repeatableRows.choose', 'Choose…'),
  required: t('repeatableRows.required', 'Add at least {min} row.'),
  minRows: t('repeatableRows.minRows', 'At least {min} rows are required. Add a row.'),
  maxRows: t('repeatableRows.maxRows', 'You can add up to {max} rows.'),
  added: t('repeatableRows.added', 'Added row {index} of {total}.'),
  duplicated: t('repeatableRows.duplicated', 'Copied row {from} to row {to}.'),
  removed: t('repeatableRows.removed', 'Removed row {index}.'),
  moved: t('repeatableRows.moved', 'Moved row {from} to position {to} of {total}.'),
}))

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder)
}

interface InternalRow {
  key: string
  values: RepeatableRowValues
}

function createEmptyValues(fields: readonly RepeatableField[]): RepeatableRowValues {
  const values: RepeatableRowValues = {}
  for (const field of fields) values[field.name] = field.defaultValue ?? ''
  return values
}

function cloneValues(fields: readonly RepeatableField[], source: RepeatableRowValues): RepeatableRowValues {
  const values: RepeatableRowValues = {}
  for (const field of fields) values[field.name] = source[field.name] ?? field.defaultValue ?? ''
  for (const [key, val] of Object.entries(source)) {
    if (!(key in values)) values[key] = val
  }
  return values
}

const sameRows = (first: readonly RepeatableRowValues[], second: readonly RepeatableRowValues[]) =>
  first.length === second.length && first.every((row, index) => {
    const other = second[index]!
    return [...new Set([...Object.keys(row), ...Object.keys(other)])].every(key => (row[key] ?? '') === (other[key] ?? ''))
  })

/**
 * Attributes for a control in a row's own content. Render them on a native input, select, or textarea:
 * its value then takes part in the row, in the form data, and in reset. A checkbox stores its `value` while ticked.
 */
export function repeatableControl(row: RepeatableRowView, fieldName: string): RepeatableControlAttributes {
  return {
    id: `${row.key}-${fieldName}`,
    name: row.controlName(fieldName),
    'data-row-index': row.index,
    'data-field-name': fieldName,
  }
}

export function formatRepeatableFieldName(groupName: string | undefined, rowIndex: number, fieldName: string): string {
  return groupName ? `${groupName}[${rowIndex}].${fieldName}` : `${fieldName}[]`
}

/** State for repeatable field groups with stable keys, focus hints, announcements, and min/max rules. */
export class RepeatableRowsState {
  noValidate = false
  private options: RepeatableRowsOptions
  private readonly id: string
  private keyCounter = 0
  /** Uncontrolled rows, or the rows as the owner last accepted them, with their keys. */
  private rows: InternalRow[]
  private owned: readonly RepeatableRowValues[] | undefined
  /** A change that waits for a controlled owner. Text edits are shown meanwhile, so the caret stays in place. */
  private pending: { rows: InternalRow[]; status: string; visible: boolean } | undefined
  private status = ''
  private touched = false
  /** Rows whose empty fields may be reported. A row added later is not blamed before anyone has filled it in. */
  private checkedRows = new Set<string>()

  constructor(id: string, options: RepeatableRowsOptions) {
    this.id = id
    this.options = options
    this.owned = options.value
    this.rows = options.value ? this.keyed(options.value) : this.buildInitialRows(options.defaultValue)
  }

  private nextKey(): string {
    return `${this.id}-row-${++this.keyCounter}`
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): RepeatableRowsLabels { return repeatableRowsLabels(this.options.labels, this.options.i18n) }
  private get effectiveMin(): number {
    if (this.options.minRows !== undefined && this.options.minRows >= 0) return this.options.minRows
    return this.options.required ? 1 : 0
  }
  private get effectiveMax(): number | undefined {
    return this.options.maxRows !== undefined && this.options.maxRows >= 0 ? this.options.maxRows : undefined
  }

  private buildInitialRows(source: readonly RepeatableRowValues[] | undefined): InternalRow[] {
    const fields = this.options.fields
    const list = source ? this.keyed(source) : []
    const min = this.options.minRows !== undefined && this.options.minRows > 0 ? this.options.minRows : 0
    while (list.length < min) {
      list.push({ key: this.nextKey(), values: createEmptyValues(fields) })
    }
    return list
  }

  private keyed(source: readonly RepeatableRowValues[], known: readonly InternalRow[] = []): InternalRow[] {
    return source.map((row, index) => ({
      key: known[index]?.key ?? this.nextKey(),
      values: cloneValues(this.options.fields, row),
    }))
  }

  private get activeRows(): InternalRow[] {
    const rows = this.pending?.visible ? this.pending.rows : this.rows
    // Columns may arrive or change after the rows.
    return rows.map(row => ({ key: row.key, values: cloneValues(this.options.fields, row.values) }))
  }

  get values(): RepeatableRowValues[] { return this.valuesOf(this.activeRows) }

  private valuesOf(rows: readonly InternalRow[]): RepeatableRowValues[] { return rows.map(row => ({ ...row.values })) }

  sync(options: RepeatableRowsOptions): void {
    this.options = options
    const { value } = options
    if (value === undefined || value === this.owned) return
    const same = this.owned !== undefined && sameRows(value, this.owned)
    this.owned = value
    if (this.pending && sameRows(value, this.valuesOf(this.pending.rows))) {
      // Accepted: moved and copied rows keep the keys, and so the elements, that they already have.
      this.rows = this.pending.rows
      this.status = this.pending.status
      this.pending = undefined
    } else if (!same) {
      this.rows = this.keyed(value, this.rows)
      this.pending = undefined
    }
  }

  setValues(rows: readonly RepeatableRowValues[]): void {
    this.rows = this.keyed(rows)
    this.pending = undefined
  }

  /** Forgets a change that the owner did not accept. Returns true when there was one. */
  dropEdit(): boolean {
    const waiting = this.pending !== undefined
    this.pending = undefined
    return waiting
  }

  /** True once the rows contain what the last change asked for. */
  get settled(): boolean { return this.pending === undefined }

  private unchanged(): RepeatableRowsResult { return { changed: false, value: this.values } }

  private request(rows: InternalRow[], status: string, focus?: RepeatableRowsFocus): RepeatableRowsResult {
    if (this.options.value === undefined) {
      this.rows = rows
      this.status = status
    } else this.pending = { rows, status, visible: !focus }
    return { changed: true, value: this.valuesOf(rows), focus }
  }

  updateField(rowIndex: number, fieldName: string, value: string): RepeatableRowsResult {
    const rows = this.activeRows
    const row = rows[rowIndex]
    if (this.locked || !row || (row.values[fieldName] ?? '') === value) return this.unchanged()
    return this.request(rows.map(item => item === row ? { ...row, values: { ...row.values, [fieldName]: value } } : item), '')
  }

  addRow(): RepeatableRowsResult {
    const rows = this.activeRows
    if (this.locked || this.isFull(rows)) return this.unchanged()
    const row: InternalRow = { key: this.nextKey(), values: createEmptyValues(this.options.fields) }
    const total = String(rows.length + 1)
    return this.request([...rows, row], fill(this.labels.added, { index: total, total }), { kind: 'field', rowKey: row.key })
  }

  duplicateRow(index: number): RepeatableRowsResult {
    const rows = this.activeRows
    const source = rows[index]
    if (this.locked || this.options.allowDuplicate === false || !source || this.isFull(rows)) return this.unchanged()
    const copy: InternalRow = { key: this.nextKey(), values: { ...source.values } }
    const status = fill(this.labels.duplicated, { from: String(index + 1), to: String(index + 2) })
    return this.request([...rows.slice(0, index + 1), copy, ...rows.slice(index + 1)], status, { kind: 'field', rowKey: copy.key })
  }

  removeRow(index: number): RepeatableRowsResult {
    const rows = this.activeRows
    if (this.locked || !rows[index] || rows.length <= this.effectiveMin) return this.unchanged()
    const next = rows.filter((_, position) => position !== index)
    const neighbour = next[index] ?? next.at(-1)
    return this.request(
      next,
      fill(this.labels.removed, { index: String(index + 1) }),
      neighbour ? { kind: 'field', rowKey: neighbour.key } : { kind: 'add' },
    )
  }

  moveRow(index: number, direction: -1 | 1): RepeatableRowsResult {
    const rows = this.activeRows
    const target = index + direction
    const row = rows[index]
    if (this.locked || this.options.allowReorder === false || !row || !rows[target]) return this.unchanged()
    const last = rows.length - 1
    // The pressed button is disabled at the end of the list, so the focus goes to the other one.
    const action = direction === -1 ? (target === 0 ? 'down' : 'up') : (target === last ? 'up' : 'down')
    const next = [...rows]
    next[index] = rows[target]!
    next[target] = row
    return this.request(
      next,
      fill(this.labels.moved, { from: String(index + 1), to: String(target + 1), total: String(rows.length) }),
      { kind: 'action', rowKey: row.key, action },
    )
  }

  private isFull(rows: readonly InternalRow[]): boolean {
    const max = this.effectiveMax
    return max !== undefined && rows.length >= max
  }

  showValidation(): void {
    this.touched = true
    for (const row of this.activeRows) this.checkedRows.add(row.key)
  }

  reset(): void {
    this.pending = undefined
    if (this.options.value === undefined) this.rows = this.buildInitialRows(this.options.defaultValue)
    this.status = ''
    this.touched = false
    this.checkedRows.clear()
  }

  get view(): RepeatableRowsView {
    const {
      fields, name, label, ariaLabel, ariaLabelledby, ariaDescribedby,
      description, errorMessage, required,
    } = this.options
    const labels = this.labels
    const rows = this.activeRows
    const min = this.effectiveMin
    const max = this.effectiveMax
    const allowDuplicate = this.options.allowDuplicate !== false
    const allowReorder = this.options.allowReorder !== false
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const full = this.isFull(rows)
    const canAdd = !this.locked && !full
    const native = behavior === 'native'

    let problem = ''
    if (!this.locked && (required || min > 0) && rows.length < min) {
      problem = min === 1
        ? fill(labels.required, { min: String(min) })
        : fill(labels.minRows, { min: String(min) })
    }
    const error = errorMessage || (this.touched || behavior === 'aria' ? problem : '')
    const customValidity = behavior === 'native' ? problem : ''

    const rowViews: RepeatableRowView[] = rows.map((row, index) => {
      const n = String(index + 1)
      return {
        key: row.key,
        index,
        label: fill(labels.rowLabel, { index: n }),
        labelId: `${row.key}-label`,
        values: row.values,
        controlName: fieldName => formatRepeatableFieldName(name, index, fieldName),
        fields: fields.map(field => {
          const id = `${row.key}-${field.name}`
          const value = row.values[field.name] ?? ''
          const missing = !!field.required && !this.locked && !value.trim()
          const fieldError = missing && (!native || this.checkedRows.has(row.key)) ? fill(labels.fieldRequired, { label: field.label }) : ''
          return {
            id,
            name: formatRepeatableFieldName(name, index, field.name),
            fieldName: field.name,
            label: field.label,
            type: field.type ?? 'text',
            value,
            options: this.choices(field, value),
            placeholder: field.placeholder,
            required: !!field.required && native && !this.locked,
            ariaRequired: !!field.required && !native,
            error: fieldError,
            describedBy: fieldError ? `${id}-error` : undefined,
            autocomplete: field.autocomplete,
            min: field.min !== undefined ? String(field.min) : undefined,
            max: field.max !== undefined ? String(field.max) : undefined,
            step: field.step !== undefined ? String(field.step) : undefined,
          }
        }),
        canRemove: !this.locked && rows.length > min,
        canDuplicate: !this.locked && allowDuplicate && !full,
        canMoveUp: !this.locked && allowReorder && index > 0,
        canMoveDown: !this.locked && allowReorder && index < rows.length - 1,
        duplicateText: labels.duplicateText,
        duplicateLabel: fill(labels.duplicate, { index: n }),
        removeText: labels.removeText,
        removeLabel: fill(labels.remove, { index: n }),
        moveUpLabel: fill(labels.moveUp, { index: n }),
        moveDownLabel: fill(labels.moveDown, { index: n }),
      }
    })

    return {
      rows: rowViews,
      canAdd,
      addLabel: labels.add,
      emptyText: labels.empty,
      limitText: full && !this.locked ? fill(labels.maxRows, { max: String(max) }) : '',
      groupLabel: ariaLabel || (!label && !ariaLabelledby ? labels.group : undefined),
      groupLabelledby: ariaLabelledby || (label && !ariaLabel ? `${this.id}-label` : undefined),
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      customValidity,
      behavior,
      locked: this.locked,
      status: this.status,
    }
  }

  /** A native select without a matching option shows nothing and leaves its name out of the form. */
  private choices(field: RepeatableField, value: string): readonly RepeatableFieldOption[] {
    const options = field.options ?? []
    if (field.type !== 'select' || options.some(option => option.value === value)) return options
    return [{ value, label: value || field.placeholder || this.labels.choose }, ...options]
  }
}

type RowControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

const isCheckbox = (control: RowControl): control is HTMLInputElement =>
  control instanceof HTMLInputElement && control.type === 'checkbox'

/** Syncs live field values and hidden validity sentinel after render. */
export function syncRepeatableRows(root: HTMLElement, view: RepeatableRowsView): void {
  const sentinel = root.querySelector<HTMLInputElement>('.repeatable-rows-sentinel')
  if (sentinel) {
    sentinel.setCustomValidity(view.customValidity)
  }
  const controls = root.querySelectorAll<RowControl>('[data-row-index][data-field-name]')
  for (const control of controls) {
    const rowIdx = Number(control.dataset.rowIndex)
    const fieldName = control.dataset.fieldName
    const row = view.rows[rowIdx]
    if (!row || !fieldName) continue
    const value = row.values[fieldName] ?? ''
    if (isCheckbox(control)) control.checked = value !== ''
    else if (control.value !== value) control.value = value
  }
}

export interface RepeatableRowsBinding {
  onValueChange(value: RepeatableRowValues[]): void
  render(): void
}

/** Connects DOM events inside `root` to `RepeatableRowsState`. Returns cleanup. */
export function connectRepeatableRows(
  root: HTMLElement,
  state: RepeatableRowsState,
  binding: RepeatableRowsBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events

  const settleEdit = connectEditSettling(signal, () => { if (state.dropEdit()) finish() })

  const applyFocus = (focus: RepeatableRowsFocus) => {
    focusAfterRender(signal, () => {
      if (!state.settled) return
      if (focus.kind === 'add') {
        return root.querySelector('.repeatable-row') ? undefined : root.querySelector<HTMLElement>('[data-repeatable-action="add"]')
      }
      const row = root.querySelector(`.repeatable-row[data-row-key="${CSS.escape(focus.rowKey)}"]`)
      return row?.querySelector<HTMLElement>(focus.kind === 'action'
        ? `[data-repeatable-action="${focus.action}"]:not(:disabled)`
        : ':is(input, select, textarea):not([type="hidden"]):not(:disabled)')
    })
  }

  const finish = (result?: RepeatableRowsResult) => {
    syncRepeatableRows(root, state.view)
    if (result?.changed) binding.onValueChange(result.value)
    binding.render()
    if (result?.focus) applyFocus(result.focus)
    if (result?.changed) settleEdit()
  }

  const handleFieldChange = (event: Event) => {
    const target = event.target
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement)) return
    const rowIndex = Number(target.dataset.rowIndex)
    const { fieldName } = target.dataset
    if (!Number.isInteger(rowIndex) || !fieldName) return
    const value = isCheckbox(target) && !target.checked ? '' : target.value
    const result = state.updateField(rowIndex, fieldName, value)
    // `change` follows the `input` that already reported the same text.
    if (result.changed || event.type === 'input') finish(result)
  }

  // The browser moves the focus here to report a missing row. A hidden control cannot say why, and the button can help.
  root.addEventListener('focusin', event => {
    if (event.target instanceof Element && event.target.classList.contains('repeatable-rows-sentinel')) {
      root.querySelector<HTMLElement>('[data-repeatable-action="add"]')?.focus()
    }
  }, { signal })

  root.addEventListener('input', handleFieldChange, { signal })
  root.addEventListener('change', handleFieldChange, { signal })

  root.addEventListener('click', event => {
    const button = event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>('[data-repeatable-action]')
      : null
    if (!button || !root.contains(button) || button.disabled) return
    const action = button.dataset.repeatableAction
    if (action === 'add') {
      finish(state.addRow())
      return
    }
    const rowIndex = Number(button.dataset.rowIndex)
    if (!Number.isInteger(rowIndex)) return
    if (action === 'duplicate') finish(state.duplicateRow(rowIndex))
    else if (action === 'remove') finish(state.removeRow(rowIndex))
    else if (action === 'up') finish(state.moveRow(rowIndex, -1))
    else if (action === 'down') finish(state.moveRow(rowIndex, 1))
  }, { signal })

  connectFieldLifecycle(root, signal, {
    leave: () => {
      state.showValidation()
      finish()
    },
    invalid: () => {
      state.showValidation()
      finish()
    },
    reset: () => {
      state.reset()
      finish()
    },
    noValidateChange: noValidate => {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      finish()
    },
  })

  syncRepeatableRows(root, state.view)
  return () => events.abort()
}
