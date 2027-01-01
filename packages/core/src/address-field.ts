import { mergeAriaIds } from './a11y.js'
import { connectEditSettling, PendingEdit } from './field-edit.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import type { ValidationBehavior } from './types.js'

export interface AddressValue {
  region: string
  city: string
  street: string
  building: string
  postcode: string
}

export interface AddressFieldLabels {
  group: string
  region: string
  city: string
  street: string
  building: string
  postcode: string
  required: string
  invalidPostcode: string
  /** Used instead of `invalidPostcode` with your own `postcodePattern`. */
  otherPostcode: string
}

export interface AddressFieldOptions {
  value?: Partial<AddressValue>
  defaultValue?: Partial<AddressValue>
  name?: string
  /** Optional `autocomplete` section prefix (e.g. `"shipping"` or `"billing"`). */
  autocompleteSection?: string
  /**
   * Pattern for the whole postcode. Defaults to the Ukrainian five digits. An empty string accepts any postcode,
   * which suits a form for several countries. A pattern that cannot be read accepts any postcode too.
   */
  postcodePattern?: RegExp | string
  labels?: Partial<AddressFieldLabels>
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

export interface AddressPartView {
  key: keyof AddressValue
  id: string
  name: string
  label: string
  value: string
  autocomplete: string
  inputMode: 'text' | 'numeric'
  required: boolean
  customValidity: string
  invalid: boolean
  describedBy: string | undefined
}

export interface AddressFieldView {
  value: AddressValue
  parts: AddressPartView[]
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  behavior: ValidationBehavior
  locked: boolean
}

const addressFieldLabels = /* @__PURE__ */ labelTable<AddressFieldLabels>(({ t }) => ({
  group: t('addressField.group', 'Address'),
  region: t('addressField.region', 'Region'),
  city: t('addressField.city', 'City'),
  street: t('addressField.street', 'Street'),
  building: t('addressField.building', 'Building / apartment'),
  postcode: t('addressField.postcode', 'Postcode'),
  required: t('addressField.required', 'Complete all required address fields.'),
  invalidPostcode: t('addressField.invalidPostcode', 'Enter a valid 5-digit postcode.'),
  otherPostcode: t('addressField.otherPostcode', 'Enter a valid postcode.'),
}))

const defaultPostcodePattern = /^\d{5}$/
/**
 * No country has a longer postcode. A pattern such as `(a+)+` takes twice as long for every further character,
 * so longer text is refused without running it.
 */
const maxPostcodeLength = 12
const addressParts = ['region', 'city', 'street', 'building', 'postcode'] as const
const partTokens: Readonly<Record<keyof AddressValue, string>> = {
  region: 'address-level1',
  city: 'address-level2',
  street: 'address-line1',
  building: 'address-line2',
  postcode: 'postal-code',
}

function normalizeAddress(input: Partial<AddressValue> | undefined): AddressValue {
  return {
    region: input?.region ?? '',
    city: input?.city ?? '',
    street: input?.street ?? '',
    building: input?.building ?? '',
    postcode: input?.postcode ?? '',
  }
}

const sameAddress = (first: Partial<AddressValue>, second: Partial<AddressValue>) => {
  const [a, b] = [normalizeAddress(first), normalizeAddress(second)]
  return addressParts.every(part => a[part] === b[part])
}

/** Compiles the application's pattern for the whole postcode. `undefined` accepts everything. */
function compilePostcodePattern(pattern: RegExp | string | undefined): RegExp | undefined {
  if (pattern === undefined) return defaultPostcodePattern
  const source = typeof pattern === 'string' ? pattern : pattern.source
  // Without `g` and `y`, a pattern does not remember where the last check ended.
  const flags = typeof pattern === 'string' ? '' : pattern.flags.replace(/[gy]/g, '')
  // An empty RegExp writes itself as `(?:)`.
  if (!source || source === '(?:)') return
  try {
    return new RegExp(`^(?:${source})$`, flags)
  } catch {
    return
  }
}

/** Structured postal address field with standard HTML `autocomplete` tokens. */
export class AddressFieldState {
  noValidate = false
  private options: AddressFieldOptions
  private readonly id: string
  private internalValue: AddressValue
  private touched = false
  private readonly edit: PendingEdit<Partial<AddressValue>>
  private pattern: { source: RegExp | string | undefined; compiled: RegExp | undefined } | undefined

  constructor(id: string, options: AddressFieldOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = normalizeAddress(options.defaultValue)
    this.edit = new PendingEdit(options.value, sameAddress)
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): AddressFieldLabels { return addressFieldLabels(this.options.labels, this.options.i18n) }

  get value(): AddressValue {
    return this.options.value !== undefined ? normalizeAddress(this.edit.read(this.options.value)) : { ...this.internalValue }
  }

  sync(options: AddressFieldOptions): void {
    this.options = options
    this.edit.sync(options.value)
  }

  setValue(value: Partial<AddressValue>): void {
    this.internalValue = normalizeAddress(value)
  }

  updatePart(part: keyof AddressValue, text: string): { changed: boolean; value: AddressValue } {
    if (this.locked) return { changed: false, value: this.value }
    const current = this.value
    if (current[part] === text) return { changed: false, value: current }
    const next: AddressValue = { ...current, [part]: text }
    if (this.options.value === undefined) this.internalValue = next
    else this.edit.request(next)
    return { changed: true, value: next }
  }

  /** Forgets an edit that the owner did not accept. Returns true when there was one. */
  dropEdit(): boolean { return this.edit.drop() }

  private postcodeProblem(postcode: string): string {
    const source = this.options.postcodePattern
    if (this.locked || !postcode) return ''
    if (!this.pattern || this.pattern.source !== source) this.pattern = { source, compiled: compilePostcodePattern(source) }
    const { compiled } = this.pattern
    if (!compiled || (postcode.length <= maxPostcodeLength && compiled.test(postcode))) return ''
    return source === undefined ? this.labels.invalidPostcode : this.labels.otherPostcode
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    this.internalValue = normalizeAddress(this.options.defaultValue)
    this.edit.drop()
    this.touched = false
  }

  get view(): AddressFieldView {
    const {
      name, autocompleteSection, label, ariaLabel, ariaLabelledby,
      ariaDescribedby, description, errorMessage, required, disabled,
    } = this.options
    const labels = this.labels
    const value = this.value
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const sectionPrefix = autocompleteSection?.trim() ? `${autocompleteSection.trim()} ` : ''
    const problems = addressParts.map(part => {
      const text = value[part].trim()
      if (required && !this.locked && !text) return labels.required
      return part === 'postcode' ? this.postcodeProblem(text) : ''
    })
    const postcodeError = problems.at(-1) === labels.required ? '' : problems.at(-1)!
    const missing = problems.includes(labels.required) ? labels.required : ''
    const validation = [postcodeError, missing].filter(Boolean).join(' ')
    const visible = this.touched || behavior === 'aria'
    const error = errorMessage || (visible ? validation : '')

    const parts = addressParts.map((key, index): AddressPartView => {
      const invalid = visible && !!problems[index]
      return {
        key,
        id: `${this.id}-${key}`,
        name: name ? `${name}[${key}]` : key,
        label: labels[key],
        value: value[key],
        autocomplete: `${sectionPrefix}${partTokens[key]}`,
        // Many countries have letters in their postcodes.
        inputMode: key === 'postcode' && this.options.postcodePattern === undefined ? 'numeric' : 'text',
        required: !!required && !disabled,
        // `required` alone would accept a control that holds only spaces.
        customValidity: behavior === 'native' ? problems[index]! : '',
        invalid,
        describedBy: invalid ? `${this.id}-error` : undefined,
      }
    })

    return {
      value,
      parts,
      groupLabel: ariaLabel || (!label && !ariaLabelledby ? labels.group : undefined),
      groupLabelledby: ariaLabelledby || (label && !ariaLabel ? `${this.id}-label` : undefined),
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      behavior,
      locked: this.locked,
    }
  }
}

export function syncAddressField(root: HTMLElement, view: AddressFieldView): void {
  for (const part of view.parts) {
    const input = root.querySelector<HTMLInputElement>(`.address-field-input[data-address-part="${part.key}"]`)
    if (!input) continue
    if (input.value !== part.value) input.value = part.value
    input.setCustomValidity(part.customValidity)
  }
}

export interface AddressFieldBinding {
  onValueChange(value: AddressValue): void
  render(): void
}

export function connectAddressField(
  root: HTMLElement,
  state: AddressFieldState,
  binding: AddressFieldBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events

  const finish = (change?: { changed: boolean; value: AddressValue }) => {
    syncAddressField(root, state.view)
    if (change?.changed) binding.onValueChange(change.value)
    binding.render()
  }

  const settleEdit = connectEditSettling(signal, () => { if (state.dropEdit()) finish() })

  root.addEventListener('input', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('address-field-input')) return
    const part = target.dataset.addressPart as keyof AddressValue | undefined
    if (!part) return
    finish(state.updatePart(part, target.value))
    settleEdit()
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

  syncAddressField(root, state.view)
  return () => events.abort()
}
