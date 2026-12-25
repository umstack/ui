import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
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
  duplicate: string
  remove: string
  moveUp: string
  moveDown: string
  empty: string
  required: string
  minRows: string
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
  required: boolean
  autocomplete: string | undefined
  min: string | undefined
  max: string | undefined
  step: string | undefined
}

export interface RepeatableRowView {
  key: string
  index: number
  label: string
  fields: RepeatableFieldView[]
  canRemove: boolean
  canDuplicate: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  duplicateLabel: string
  removeLabel: string
  moveUpLabel: string
  moveDownLabel: string
}

export interface RepeatableRowsView {
  rows: RepeatableRowView[]
  canAdd: boolean
  addLabel: string
  emptyText: string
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
  focus?: { kind: 'field'; rowIndex: number } | { kind: 'action'; rowIndex: number; action: 'up' | 'down' } | { kind: 'add' }
}

const defaultLabels: RepeatableRowsLabels = {
  group: 'Repeatable rows',
  rowLabel: 'Row {index}',
  add: 'Add row',
  duplicate: 'Copy row {index}',
  remove: 'Remove row {index}',
  moveUp: 'Move row {index} up',
  moveDown: 'Move row {index} down',
  empty: 'No rows yet.',
  required: 'Add at least {min} row.',
  minRows: 'At least {min} rows are required.',
  maxRows: 'You can add up to {max} rows.',
  added: 'Added row {index} of {total}.',
  duplicated: 'Copied row {from} to row {to}.',
  removed: 'Removed row {index}.',
  moved: 'Moved row {from} to position {to} of {total}.',
}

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

export function formatRepeatableFieldName(groupName: string | undefined, rowIndex: number, fieldName: string): string {
  return groupName ? `${groupName}[${rowIndex}].${fieldName}` : `${fieldName}[]`
}

/** State for repeatable field groups with stable keys, focus hints, announcements, and min/max rules. */
export class RepeatableRowsState {
  noValidate = false
  private options: RepeatableRowsOptions
  private readonly id: string
  private keyCounter = 0
  private internalRows: InternalRow[] = []
  private controlledKeys: string[] = []
  private status = ''
  private touched = false

  constructor(id: string, options: RepeatableRowsOptions) {
    this.id = id
    this.options = options
    this.internalRows = this.buildInitialRows(options.defaultValue)
    if (options.value) {
      this.controlledKeys = options.value.map(() => this.nextKey())
    }
  }

  private nextKey(): string {
    return `${this.id}-row-${++this.keyCounter}`
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): RepeatableRowsLabels { return { ...defaultLabels, ...this.options.labels } }
  private get effectiveMin(): number {
    if (this.options.minRows !== undefined && this.options.minRows >= 0) return this.options.minRows
    return this.options.required ? 1 : 0
  }
  private get effectiveMax(): number | undefined {
    return this.options.maxRows !== undefined && this.options.maxRows >= 0 ? this.options.maxRows : undefined
  }

  private buildInitialRows(source: readonly RepeatableRowValues[] | undefined): InternalRow[] {
    const fields = this.options.fields
    const list = source ? source.map(row => ({ key: this.nextKey(), values: cloneValues(fields, row) })) : []
    const min = this.options.minRows !== undefined && this.options.minRows > 0 ? this.options.minRows : 0
    while (list.length < min) {
      list.push({ key: this.nextKey(), values: createEmptyValues(fields) })
    }
    return list
  }

  private get activeRows(): InternalRow[] {
    const fields = this.options.fields
    if (this.options.value !== undefined) {
      while (this.controlledKeys.length < this.options.value.length) {
        this.controlledKeys.push(this.nextKey())
      }
      if (this.controlledKeys.length > this.options.value.length) {
        this.controlledKeys.length = this.options.value.length
      }
      return this.options.value.map((values, index) => ({
        key: this.controlledKeys[index]!,
        values: cloneValues(fields, values),
      }))
    }
    return this.internalRows
  }

  get values(): RepeatableRowValues[] {
    return this.activeRows.map(row => ({ ...row.values }))
  }

  sync(options: RepeatableRowsOptions): void {
    this.options = options
  }

  setValues(rows: readonly RepeatableRowValues[]): void {
    this.internalRows = rows.map(row => ({ key: this.nextKey(), values: cloneValues(this.options.fields, row) }))
  }

  updateField(rowIndex: number, fieldName: string, value: string): RepeatableRowsResult {
    const rows = this.activeRows
    if (this.locked || rowIndex < 0 || rowIndex >= rows.length) {
      return { changed: false, value: this.values }
    }
    const nextRows = rows.map((row, idx) =>
      idx === rowIndex ? { ...row, values: { ...row.values, [fieldName]: value } } : row)
    this.commitRows(nextRows)
    return { changed: true, value: nextRows.map(r => ({ ...r.values })) }
  }

  addRow(): RepeatableRowsResult {
    const rows = this.activeRows
    const max = this.effectiveMax
    if (this.locked || (max !== undefined && rows.length >= max)) {
      return { changed: false, value: this.values }
    }
    const nextRow: InternalRow = { key: this.nextKey(), values: createEmptyValues(this.options.fields) }
    const nextRows = [...rows, nextRow]
    if (this.options.value !== undefined) this.controlledKeys = [...this.controlledKeys, nextRow.key]
    this.commitRows(nextRows)
    this.status = fill(this.labels.added, { index: String(nextRows.length), total: String(nextRows.length) })
    return {
      changed: true,
      value: nextRows.map(r => ({ ...r.values })),
      focus: { kind: 'field', rowIndex: nextRows.length - 1 },
    }
  }

  duplicateRow(index: number): RepeatableRowsResult {
    const rows = this.activeRows
    const max = this.effectiveMax
    if (this.locked || this.options.allowDuplicate === false || index < 0 || index >= rows.length) {
      return { changed: false, value: this.values }
    }
    if (max !== undefined && rows.length >= max) {
      return { changed: false, value: this.values }
    }
    const copy: InternalRow = { key: this.nextKey(), values: { ...rows[index]!.values } }
    const nextRows = [...rows.slice(0, index + 1), copy, ...rows.slice(index + 1)]
    if (this.options.value !== undefined) {
      this.controlledKeys = [...this.controlledKeys.slice(0, index + 1), copy.key, ...this.controlledKeys.slice(index + 1)]
    }
    this.commitRows(nextRows)
    this.status = fill(this.labels.duplicated, { from: String(index + 1), to: String(index + 2) })
    return {
      changed: true,
      value: nextRows.map(r => ({ ...r.values })),
      focus: { kind: 'field', rowIndex: index + 1 },
    }
  }

  removeRow(index: number): RepeatableRowsResult {
    const rows = this.activeRows
    if (this.locked || index < 0 || index >= rows.length || rows.length <= this.effectiveMin) {
      return { changed: false, value: this.values }
    }
    const nextRows = rows.filter((_, i) => i !== index)
    if (this.options.value !== undefined) {
      this.controlledKeys = this.controlledKeys.filter((_, i) => i !== index)
    }
    this.commitRows(nextRows)
    this.status = fill(this.labels.removed, { index: String(index + 1) })
    const focus = nextRows.length > 0
      ? { kind: 'field' as const, rowIndex: Math.min(index, nextRows.length - 1) }
      : { kind: 'add' as const }
    return { changed: true, value: nextRows.map(r => ({ ...r.values })), focus }
  }

  moveRow(index: number, direction: -1 | 1): RepeatableRowsResult {
    const rows = this.activeRows
    const target = index + direction
    if (this.locked || this.options.allowReorder === false || index < 0 || index >= rows.length || target < 0 || target >= rows.length) {
      return { changed: false, value: this.values }
    }
    const nextRows = [...rows]
    const [moved] = nextRows.splice(index, 1)
    nextRows.splice(target, 0, moved!)
    if (this.options.value !== undefined) {
      const nextKeys = [...this.controlledKeys]
      const [movedKey] = nextKeys.splice(index, 1)
      nextKeys.splice(target, 0, movedKey!)
      this.controlledKeys = nextKeys
    }
    this.commitRows(nextRows)
    this.status = fill(this.labels.moved, {
      from: String(index + 1),
      to: String(target + 1),
      total: String(nextRows.length),
    })
    const action = direction === -1
      ? (target === 0 ? 'down' : 'up')
      : (target === nextRows.length - 1 ? 'up' : 'down')
    return {
      changed: true,
      value: nextRows.map(r => ({ ...r.values })),
      focus: { kind: 'action', rowIndex: target, action },
    }
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    this.internalRows = this.buildInitialRows(this.options.defaultValue)
    this.status = ''
    this.touched = false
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
    const canAdd = !this.locked && (max === undefined || rows.length < max)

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
        fields: fields.map(field => ({
          id: `${row.key}-${field.name}`,
          name: formatRepeatableFieldName(name, index, field.name),
          fieldName: field.name,
          label: field.label,
          type: field.type ?? 'text',
          value: row.values[field.name] ?? '',
          options: field.options ?? [],
          placeholder: field.placeholder,
          required: !!field.required,
          autocomplete: field.autocomplete,
          min: field.min !== undefined ? String(field.min) : undefined,
          max: field.max !== undefined ? String(field.max) : undefined,
          step: field.step !== undefined ? String(field.step) : undefined,
        })),
        canRemove: !this.locked && rows.length > min,
        canDuplicate: !this.locked && allowDuplicate && (max === undefined || rows.length < max),
        canMoveUp: !this.locked && allowReorder && index > 0,
        canMoveDown: !this.locked && allowReorder && index < rows.length - 1,
        duplicateLabel: fill(labels.duplicate, { index: n }),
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

  private commitRows(nextRows: InternalRow[]): void {
    if (this.options.value === undefined) {
      this.internalRows = nextRows
    }
  }
}

/** Syncs live field values and hidden validity sentinel after render. */
export function syncRepeatableRows(root: HTMLElement, view: RepeatableRowsView): void {
  const sentinel = root.querySelector<HTMLInputElement>('.repeatable-rows-sentinel')
  if (sentinel) {
    sentinel.setCustomValidity(view.customValidity)
  }
  const controls = root.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-row-index][data-field-name]')
  for (const control of controls) {
    const rowIdx = Number(control.dataset.rowIndex)
    const fieldName = control.dataset.fieldName
    const row = view.rows[rowIdx]
    if (!row || !fieldName) continue
    const field = row.fields.find(f => f.fieldName === fieldName)
    if (field && control.value !== field.value) control.value = field.value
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

  const applyFocus = (focus: RepeatableRowsResult['focus']) => {
    if (!focus) return
    queueMicrotask(() => {
      if (signal.aborted) return
      if (focus.kind === 'add') {
        root.querySelector<HTMLButtonElement>('[data-repeatable-action="add"]')?.focus()
        return
      }
      if (focus.kind === 'field') {
        const firstField = root.querySelector<HTMLElement>(
          `.repeatable-row[data-row-index="${focus.rowIndex}"] input, .repeatable-row[data-row-index="${focus.rowIndex}"] select`,
        )
        firstField?.focus()
        return
      }
      const btn = root.querySelector<HTMLButtonElement>(
        `.repeatable-row[data-row-index="${focus.rowIndex}"] [data-repeatable-action="${focus.action}"]`,
      )
      btn?.focus()
    })
  }

  const finish = (result?: RepeatableRowsResult) => {
    syncRepeatableRows(root, state.view)
    if (result?.changed) binding.onValueChange(result.value)
    binding.render()
    applyFocus(result?.focus)
  }

  const handleFieldChange = (event: Event) => {
    const target = event.target
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return
    const rowIndex = Number(target.dataset.rowIndex)
    const fieldName = target.dataset.fieldName
    if (!Number.isInteger(rowIndex) || !fieldName) return
    finish(state.updateField(rowIndex, fieldName, target.value))
  }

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
