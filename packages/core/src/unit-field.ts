import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { ValidationBehavior } from './types.js'

export interface UnitOption {
  value: string
  symbol: string
  label: string
}

export interface UnitFieldLabels {
  field: string
  unit: string
  required: string
  invalid: string
  negative: string
  min: string
  max: string
}

export interface UnitFieldOptions {
  value?: string
  defaultValue?: string
  /** Fixed unit code or currently selected unit when `units` has more than one entry. */
  unit?: string
  defaultUnit?: string
  /** Symbol shown next to the input when `units` is not passed (defaults to `unit`). */
  unitSymbol?: string
  /** Spoken unit name read with the value when fixed (e.g. "kilograms", "square metres"). */
  unitLabel?: string
  /** Selectable units. With two or more entries, renders a native unit selector. */
  units?: readonly UnitOption[]
  min?: number
  max?: number
  step?: number
  allowNegative?: boolean
  labels?: Partial<UnitFieldLabels>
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

export interface UnitFieldChange {
  value?: string
  unit?: string
}

export interface UnitFieldView {
  text: string
  value: string
  unit: string
  symbol: string
  unitName: string
  units: readonly UnitOption[]
  inputLabel: string | undefined
  unitSelectLabel: string
  describedBy: string | undefined
  error: string
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  status: string
}

const defaultLabels: UnitFieldLabels = {
  field: 'Measurement',
  unit: 'Unit',
  required: 'Enter a value.',
  invalid: 'Enter a valid number.',
  negative: 'Enter zero or more.',
  min: 'Enter {min} or more.',
  max: 'Enter {max} or less.',
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder)
}

/** Parses user-typed decimal text (dot or comma decimal separator, ignoring spaces) into canonical string or undefined. */
export function parseUnitNumber(raw: string): { kind: 'empty' } | { kind: 'number'; value: string; numeric: number } | { kind: 'invalid' } {
  const cleaned = raw.trim().replace(/[\s\u00a0\u202f]+/g, '')
  if (!cleaned) return { kind: 'empty' }
  // Accept comma or dot as decimal separator if there is at most one separator
  const normalized = cleaned.replace(',', '.')
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) return { kind: 'invalid' }
  const numeric = Number(normalized)
  if (!Number.isFinite(numeric)) return { kind: 'invalid' }
  return { kind: 'number', value: String(numeric), numeric }
}

/** Measurement field with a fixed or selectable unit announced alongside the value. */
export class UnitFieldState {
  noValidate = false
  private options: UnitFieldOptions
  private readonly id: string
  private internalValue: string
  private internalUnit: string
  private draft: string | undefined
  private status = ''
  private touched = false

  constructor(id: string, options: UnitFieldOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = options.defaultValue ?? ''
    this.internalUnit = options.defaultUnit ?? options.unit ?? options.units?.[0]?.value ?? ''
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): UnitFieldLabels { return { ...defaultLabels, ...this.options.labels } }
  private get rawValue(): string { return this.options.value ?? this.internalValue }

  get unit(): string {
    return this.options.unit ?? this.internalUnit ?? this.options.units?.[0]?.value ?? ''
  }

  get value(): string {
    const text = this.draft ?? this.rawValue
    const parsed = parseUnitNumber(text)
    return parsed.kind === 'number' ? parsed.value : ''
  }

  sync(options: UnitFieldOptions): void {
    this.options = options
  }

  setValue(value: string): void {
    this.internalValue = value
    this.draft = undefined
  }

  setUnit(unit: string): void {
    this.internalUnit = unit
  }

  input(text: string): UnitFieldChange {
    if (this.locked) return {}
    const parsed = parseUnitNumber(text)
    const canonical = parsed.kind === 'number' ? parsed.value : ''
    if (this.options.value === undefined) {
      this.draft = text
      if (canonical === this.internalValue) return {}
      this.internalValue = canonical
      return { value: canonical }
    }
    if (parsed.kind !== 'number') {
      this.draft = text
      return canonical === this.rawValue ? {} : { value: canonical }
    }
    this.draft = undefined
    return canonical === this.rawValue ? {} : { value: canonical }
  }

  commit(): void {
    if (this.draft === undefined) return
    const parsed = parseUnitNumber(this.draft)
    if (parsed.kind === 'number' || parsed.kind === 'empty') {
      this.draft = undefined
    }
  }

  selectUnit(unit: string): UnitFieldChange {
    const units = this.options.units ?? []
    const found = units.find(u => u.value === unit)
    if (this.locked || !found || unit === this.unit) return {}
    if (this.options.unit === undefined) this.internalUnit = unit
    const currentVal = this.value
    this.status = currentVal ? `${currentVal} ${found.label}` : found.label
    return { unit }
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    this.internalValue = this.options.defaultValue ?? ''
    this.internalUnit = this.options.defaultUnit ?? this.options.unit ?? this.options.units?.[0]?.value ?? ''
    this.draft = undefined
    this.status = ''
    this.touched = false
  }

  get view(): UnitFieldView {
    const {
      units = [], unitSymbol, unitLabel, min, max, allowNegative = false,
      label, ariaLabel, ariaLabelledby, ariaDescribedby, description, errorMessage, required,
    } = this.options
    const labels = this.labels
    const unit = this.unit
    const matched = units.find(u => u.value === unit)
    const selectable = units.length > 1
    const symbol = matched?.symbol ?? unitSymbol ?? unit
    const unitName = matched?.label ?? unitLabel ?? symbol
    const text = this.draft ?? this.rawValue
    const parsed = parseUnitNumber(text)
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')

    let problem = ''
    if (!this.locked) {
      if (parsed.kind === 'invalid') {
        problem = labels.invalid
      } else if (parsed.kind === 'number') {
        if (!allowNegative && min === undefined && parsed.numeric < 0) {
          problem = labels.negative
        } else if (min !== undefined && parsed.numeric < min) {
          problem = fill(labels.min, { min: `${min} ${symbol}`.trim() })
        } else if (max !== undefined && parsed.numeric > max) {
          problem = fill(labels.max, { max: `${max} ${symbol}`.trim() })
        }
      }
    }

    const missing = required && !this.locked && parsed.kind === 'empty' ? labels.required : ''
    const validation = problem || missing
    const error = errorMessage || (this.touched || behavior === 'aria' ? validation : '')
    const customValidity = behavior === 'native' ? (problem || missing) : ''
    const fieldName = ariaLabel || label

    return {
      text,
      value: parsed.kind === 'number' ? parsed.value : '',
      unit,
      symbol,
      unitName,
      units: selectable ? units : [],
      inputLabel: ariaLabelledby || (label && !ariaLabel) ? undefined : fieldName || labels.field,
      unitSelectLabel: fieldName ? `${fieldName}: ${labels.unit}` : labels.unit,
      describedBy: mergeAriaIds(
        ariaDescribedby,
        !selectable && unitName ? `${this.id}-unit` : undefined,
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
}

export function syncUnitField(root: HTMLElement, view: UnitFieldView): void {
  const input = root.querySelector<HTMLInputElement>('.unit-field-input')
  if (input) {
    if (input.value !== view.text) input.value = view.text
    input.setCustomValidity(view.customValidity)
  }
  const select = root.querySelector<HTMLSelectElement>('.unit-field-select')
  if (select && select.value !== view.unit) select.value = view.unit
  const hiddenVal = root.querySelector<HTMLInputElement>('.unit-field-value')
  if (hiddenVal && hiddenVal.value !== view.value) hiddenVal.value = view.value
  const hiddenUnit = root.querySelector<HTMLInputElement>('.unit-field-unit-value')
  if (hiddenUnit && hiddenUnit.value !== view.unit) hiddenUnit.value = view.unit
}

export interface UnitFieldBinding {
  onValueChange(value: string): void
  onUnitChange(unit: string): void
  render(): void
}

export function connectUnitField(root: HTMLElement, state: UnitFieldState, binding: UnitFieldBinding): () => void {
  const events = new AbortController()
  const { signal } = events

  const finish = (change: UnitFieldChange = {}) => {
    syncUnitField(root, state.view)
    if (change.unit !== undefined) binding.onUnitChange(change.unit)
    if (change.value !== undefined) binding.onValueChange(change.value)
    binding.render()
  }

  root.addEventListener('input', event => {
    if (!(event.target instanceof HTMLInputElement) || !event.target.classList.contains('unit-field-input')) return
    finish(state.input(event.target.value))
  }, { signal })

  root.addEventListener('change', event => {
    if (event.target instanceof HTMLInputElement && event.target.classList.contains('unit-field-input')) {
      state.commit()
      state.showValidation()
      finish()
    } else if (event.target instanceof HTMLSelectElement && event.target.classList.contains('unit-field-select')) {
      finish(state.selectUnit(event.target.value))
    }
  }, { signal })

  connectFieldLifecycle(root, signal, {
    leave: () => {
      state.commit()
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

  syncUnitField(root, state.view)
  return () => events.abort()
}
