import { mergeAriaIds } from './a11y.js'
import { dateLocale } from './date.js'
import { connectEditSettling } from './field-edit.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable, pageLocale } from './i18n/labels.js'
import { compareDecimals, decimalMark, groupMark, isDecimal, isDecimalStep, normalizeDecimal, splitMoney } from './money.js'
import type { ValidationBehavior } from './types.js'

export interface UnitOption {
  value: string
  symbol: string
  label: string
  /** Limits of this unit, used instead of the field's own. Changing the unit does not convert the number. */
  min?: number | string
  max?: number | string
}

export interface UnitFieldLabels {
  field: string
  unit: string
  required: string
  invalid: string
  negative: string
  min: string
  max: string
  /** `{step}` is the smallest accepted step with its unit. */
  step: string
}

export interface UnitFieldOptions {
  /** Exact decimal string with a dot, such as `24.5`, or an empty string. */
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
  /** Limits and step in the current unit. Pass a decimal string when a number cannot hold it exactly. */
  min?: number | string
  max?: number | string
  step?: number | string
  allowNegative?: boolean
  /** Language of the decimal mark. Defaults to the reader's. */
  locale?: string
  labels?: Partial<UnitFieldLabels>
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

const unitFieldLabels = /* @__PURE__ */ labelTable<UnitFieldLabels>(({ t }) => ({
  field: t('unitField.field', 'Measurement'),
  unit: t('unitField.unit', 'Unit'),
  required: t('unitField.required', 'Enter a value.'),
  invalid: t('unitField.invalid', 'Enter a valid number.'),
  negative: t('unitField.negative', 'Enter zero or more.'),
  min: t('unitField.min', 'Enter {min} or more.'),
  max: t('unitField.max', 'Enter {max} or less.'),
  step: t('unitField.step', 'Enter a multiple of {step}.'),
}))

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder)
}

/** Digits in groups of three with one mark, such as `1,234,567`. A leading zero cannot be a group. */
const isGrouped = (text: string) => /^[1-9]\d{0,2}(?:([.,])\d{3})(?:\1\d{3})*$/.test(text)

/**
 * Reads a typed or pasted number as an exact decimal string, never through a floating point number.
 * `1,234` is a thousand only in a language that groups digits with a comma. Elsewhere the comma is the decimal mark.
 */
export function parseUnitNumber(
  raw: string,
  locale?: string,
): { kind: 'empty' } | { kind: 'number'; value: string; numeric: number } | { kind: 'invalid' } {
  if (!raw.trim()) return { kind: 'empty' }
  const parts = splitMoney(raw)
  if (!parts || parts.tokens.length || raw.includes('(')) return { kind: 'invalid' }
  let number = parts.number
  const last = Math.max(number.lastIndexOf('.'), number.lastIndexOf(','))
  if (last >= 0) {
    const mark = number[last]!
    const whole = number.slice(0, last)
    const repeated = whole.includes(mark)
    if (isGrouped(number) && (repeated || mark === groupMark(dateLocale(locale)))) number = number.replaceAll(mark, '')
    else if (repeated || (/[.,]/.test(whole) && !isGrouped(whole))) return { kind: 'invalid' }
    else number = `${whole.replace(/[.,]/g, '') || '0'}.${number.slice(last + 1)}`
  }
  const value = normalizeDecimal(`${parts.negative ? '-' : ''}${number}`)
  return value === undefined ? { kind: 'invalid' } : { kind: 'number', value, numeric: Number(value) }
}

/** Limits come as numbers or decimal strings. `String(1e-7)` is not a plain decimal, so it is written out. */
function plainLimit(limit: number | string | undefined): string | undefined {
  if (limit === undefined) return
  const plain = normalizeDecimal(String(limit))
  return plain ?? (typeof limit === 'number' ? normalizeDecimal(limit.toFixed(20)) : undefined)
}

/** Measurement field with a fixed or selectable unit announced alongside the value. */
export class UnitFieldState {
  noValidate = false
  private options: UnitFieldOptions
  private readonly id: string
  private internalValue: string
  private internalUnit: string
  private lastRawValue: string
  private draft: string | undefined
  private requested: string | undefined
  private announcing: { value: string; unit: string } | undefined
  private status = ''
  private touched = false

  constructor(id: string, options: UnitFieldOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = options.defaultValue ?? ''
    this.internalUnit = options.defaultUnit ?? options.unit ?? options.units?.[0]?.value ?? ''
    this.lastRawValue = this.rawValue
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get locale(): string | undefined { return pageLocale(this.options.locale, this.options.i18n) }
  private get labels(): UnitFieldLabels { return unitFieldLabels(this.options.labels, this.options.i18n) }
  private get rawValue(): string { return this.options.value ?? this.internalValue }
  /** Canonical owner value, empty without one, or `undefined` when the owner supplied something unreadable. */
  private get accepted(): string | undefined { return this.rawValue.trim() ? normalizeDecimal(this.rawValue) : '' }
  private get text(): string { return this.draft ?? this.display(this.accepted ?? this.rawValue) }

  /** What the field currently says. Owner values are never read back from their displayed text. */
  private get current(): ReturnType<typeof parseUnitNumber> {
    if (this.draft !== undefined) return parseUnitNumber(this.draft, this.locale)
    const { accepted } = this
    if (accepted === '') return { kind: 'empty' }
    return accepted === undefined ? { kind: 'invalid' } : { kind: 'number', value: accepted, numeric: Number(accepted) }
  }

  /** Units may arrive after the field. A native select then shows the first one. */
  get unit(): string { return this.options.unit ?? (this.internalUnit || this.options.units?.[0]?.value || '') }

  get value(): string { return this.current.kind === 'number' ? this.accepted ?? '' : '' }

  sync(options: UnitFieldOptions): void {
    this.options = options
    if (this.rawValue !== this.lastRawValue) {
      this.lastRawValue = this.rawValue
      const { accepted } = this
      // An owner accepting the typed number must not rewrite the text under the caret.
      const answersEdit = accepted !== undefined && accepted === this.requested
      if (!answersEdit && this.valueOf(this.current) !== accepted) this.draft = undefined
      this.requested = undefined
    }
    this.settleStatus()
  }

  setValue(value: string): void {
    this.internalValue = value
    this.lastRawValue = this.rawValue
    this.draft = this.requested = undefined
  }

  setUnit(unit: string): void { this.internalUnit = unit }

  /** Records typed or pasted text. Unreadable text reports an empty value, never the previous number. */
  input(text: string): UnitFieldChange {
    if (this.locked) return {}
    this.draft = text
    const next = this.valueOf(parseUnitNumber(text, this.locale))
    if (next === this.accepted) {
      this.requested = undefined
      return {}
    }
    if (this.options.value === undefined) {
      this.internalValue = next
      this.lastRawValue = next
    } else this.requested = next
    return { value: next }
  }

  /** Forgets an edit that the owner did not accept. Returns true when there was one. */
  dropEdit(): boolean {
    if (this.requested === undefined) return false
    this.draft = this.requested = undefined
    return true
  }

  /** Finishes a text edit: a readable draft is shown as it was read, and an unreadable one stays as typed. */
  commit(): void {
    if (this.draft !== undefined && this.current.kind !== 'invalid') this.draft = undefined
  }

  /** Changes the unit and keeps the number as it is: the field does not convert between units. */
  selectUnit(unit: string): UnitFieldChange {
    if (this.locked || unit === this.unit || !this.options.units?.some(item => item.value === unit)) return {}
    if (this.options.unit === undefined) this.internalUnit = unit
    // A number that does not suit the new unit is explained at once; an empty field is not blamed yet.
    if (this.text.trim()) this.touched = true
    this.announcing = { value: this.value, unit }
    this.settleStatus()
    return { unit }
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.internalValue = this.options.defaultValue ?? ''
    this.internalUnit = this.options.defaultUnit ?? this.options.unit ?? this.options.units?.[0]?.value ?? ''
    this.lastRawValue = this.rawValue
    this.draft = this.requested = this.announcing = undefined
    this.status = ''
    this.touched = false
  }

  private valueOf(reading: ReturnType<typeof parseUnitNumber>): string { return reading.kind === 'number' ? reading.value : '' }

  /** Only the decimal mark follows the language. Without group marks, nobody can misread `1,234`. */
  private display(value: string): string {
    return isDecimal(value) ? value.replace('.', decimalMark(dateLocale(this.locale))) : value
  }

  /** Announces a new unit once a controlled owner has accepted it. */
  private settleStatus(): void {
    if (this.announcing?.unit !== this.unit) return
    const label = this.options.units?.find(item => item.value === this.unit)?.label ?? this.unit
    this.status = `${this.display(this.announcing.value)} ${label}`.trim()
    this.announcing = undefined
  }

  private problem(symbol: string, matched: UnitOption | undefined): string {
    const { current, labels, options } = this
    if (this.locked || current.kind === 'empty') return ''
    if (current.kind === 'invalid') return labels.invalid
    const [min, max, step] = [matched?.min ?? options.min, matched?.max ?? options.max, options.step].map(plainLimit)
    const show = (limit: string) => `${this.display(limit)} ${symbol}`.trim()
    if (min === undefined && !options.allowNegative && compareDecimals(current.value, '0') === -1) return labels.negative
    if (compareDecimals(current.value, min) === -1) return fill(labels.min, { min: show(min!) })
    if (compareDecimals(current.value, max) === 1) return fill(labels.max, { max: show(max!) })
    return isDecimalStep(current.value, step, min) ? '' : fill(labels.step, { step: show(step!) })
  }

  get view(): UnitFieldView {
    const {
      units = [], unitSymbol, unitLabel,
      label, ariaLabel, ariaLabelledby, ariaDescribedby, description, errorMessage, required,
    } = this.options
    const labels = this.labels
    const unit = this.unit
    const matched = units.find(u => u.value === unit)
    const selectable = units.length > 1
    const symbol = matched?.symbol ?? unitSymbol ?? unit
    const unitName = matched?.label ?? unitLabel ?? symbol
    const { current } = this
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const problem = this.problem(symbol, matched)
    const missing = required && !this.locked && current.kind === 'empty' ? labels.required : ''
    const validation = problem || missing
    const error = errorMessage || (this.touched || behavior === 'aria' ? validation : '')
    const customValidity = behavior === 'native' ? validation : ''
    const fieldName = ariaLabel || label

    return {
      text: this.text,
      value: this.value,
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

  const settleEdit = connectEditSettling(signal, () => { if (state.dropEdit()) finish() })

  root.addEventListener('input', event => {
    if (!(event.target instanceof HTMLInputElement) || !event.target.classList.contains('unit-field-input')) return
    finish(state.input(event.target.value))
    settleEdit()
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
