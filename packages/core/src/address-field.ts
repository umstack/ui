import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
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
}

export interface AddressFieldOptions {
  value?: Partial<AddressValue>
  defaultValue?: Partial<AddressValue>
  name?: string
  /** Optional `autocomplete` section prefix (e.g. `"shipping"` or `"billing"`). */
  autocompleteSection?: string
  /** Optional postcode validation regex. Defaults to Ukrainian 5-digit postcode `/^\d{5}$/`. */
  postcodePattern?: RegExp | string
  labels?: Partial<AddressFieldLabels>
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

const defaultLabels: AddressFieldLabels = {
  group: 'Address',
  region: 'Region',
  city: 'City',
  street: 'Street',
  building: 'Building / apartment',
  postcode: 'Postcode',
  required: 'Complete all required address fields.',
  invalidPostcode: 'Enter a valid 5-digit postcode.',
}

const defaultPostcodePattern = /^\d{5}$/

function normalizeAddress(input: Partial<AddressValue> | undefined): AddressValue {
  return {
    region: input?.region ?? '',
    city: input?.city ?? '',
    street: input?.street ?? '',
    building: input?.building ?? '',
    postcode: input?.postcode ?? '',
  }
}

function compilePostcodePattern(pattern: RegExp | string | undefined): RegExp {
  if (!pattern) return defaultPostcodePattern
  if (pattern instanceof RegExp) return pattern
  try {
    return new RegExp(pattern)
  } catch {
    return defaultPostcodePattern
  }
}

/** Structured postal address field with standard HTML `autocomplete` tokens. */
export class AddressFieldState {
  noValidate = false
  private options: AddressFieldOptions
  private readonly id: string
  private internalValue: AddressValue
  private touched = false

  constructor(id: string, options: AddressFieldOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = normalizeAddress(options.defaultValue)
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): AddressFieldLabels { return { ...defaultLabels, ...this.options.labels } }

  get value(): AddressValue {
    return this.options.value !== undefined ? normalizeAddress(this.options.value) : { ...this.internalValue }
  }

  sync(options: AddressFieldOptions): void {
    this.options = options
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
    return { changed: true, value: next }
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    this.internalValue = normalizeAddress(this.options.defaultValue)
    this.touched = false
  }

  get view(): AddressFieldView {
    const {
      name, autocompleteSection, postcodePattern, label, ariaLabel, ariaLabelledby,
      ariaDescribedby, description, errorMessage, required, disabled,
    } = this.options
    const labels = this.labels
    const value = this.value
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const sectionPrefix = autocompleteSection?.trim() ? `${autocompleteSection.trim()} ` : ''
    const partName = (part: keyof AddressValue) => (name ? `${name}[${part}]` : part)
    const pattern = compilePostcodePattern(postcodePattern)
    const postcodeBad = !this.locked && value.postcode.trim().length > 0 && !pattern.test(value.postcode.trim())
    const postcodeError = postcodeBad ? labels.invalidPostcode : ''

    const parts: AddressPartView[] = [
      {
        key: 'region',
        id: `${this.id}-region`,
        name: partName('region'),
        label: labels.region,
        value: value.region,
        autocomplete: `${sectionPrefix}address-level1`,
        inputMode: 'text',
        required: !!required && !disabled,
        customValidity: '',
      },
      {
        key: 'city',
        id: `${this.id}-city`,
        name: partName('city'),
        label: labels.city,
        value: value.city,
        autocomplete: `${sectionPrefix}address-level2`,
        inputMode: 'text',
        required: !!required && !disabled,
        customValidity: '',
      },
      {
        key: 'street',
        id: `${this.id}-street`,
        name: partName('street'),
        label: labels.street,
        value: value.street,
        autocomplete: `${sectionPrefix}address-line1`,
        inputMode: 'text',
        required: !!required && !disabled,
        customValidity: '',
      },
      {
        key: 'building',
        id: `${this.id}-building`,
        name: partName('building'),
        label: labels.building,
        value: value.building,
        autocomplete: `${sectionPrefix}address-line2`,
        inputMode: 'text',
        required: !!required && !disabled,
        customValidity: '',
      },
      {
        key: 'postcode',
        id: `${this.id}-postcode`,
        name: partName('postcode'),
        label: labels.postcode,
        value: value.postcode,
        autocomplete: `${sectionPrefix}postal-code`,
        inputMode: 'numeric',
        required: !!required && !disabled,
        customValidity: behavior === 'native' ? postcodeError : '',
      },
    ]

    const missing = required && !this.locked
      && (!value.region.trim() || !value.city.trim() || !value.street.trim() || !value.building.trim() || !value.postcode.trim())
      ? labels.required
      : ''
    const validation = postcodeError || missing
    const error = errorMessage || (this.touched || behavior === 'aria' ? validation : '')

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

  root.addEventListener('input', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('address-field-input')) return
    const part = target.dataset.addressPart as keyof AddressValue | undefined
    if (!part) return
    finish(state.updatePart(part, target.value))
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
