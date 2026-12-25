import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { ValidationBehavior } from './types.js'

export interface UkrainianNameValue {
  surname: string
  firstName: string
  patronymic: string
}

export interface UkrainianNameFieldLabels {
  group: string
  surname: string
  firstName: string
  patronymic: string
  patronymicHint: string
  required: string
  pastedFullName: string
}

export interface UkrainianNameFieldOptions {
  value?: Partial<UkrainianNameValue>
  defaultValue?: Partial<UkrainianNameValue>
  name?: string
  /** Patronymic is optional by default; set true only where required by law. */
  patronymicRequired?: boolean
  labels?: Partial<UkrainianNameFieldLabels>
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

export interface UkrainianNamePartView {
  key: keyof UkrainianNameValue
  id: string
  name: string
  label: string
  value: string
  autocomplete: string
  required: boolean
  hint: string | undefined
}

export interface UkrainianNameFieldView {
  value: UkrainianNameValue
  parts: UkrainianNamePartView[]
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  behavior: ValidationBehavior
  locked: boolean
  status: string
}

const defaultLabels: UkrainianNameFieldLabels = {
  group: 'Full name',
  surname: 'Surname',
  firstName: 'First name',
  patronymic: 'Patronymic',
  patronymicHint: 'Optional',
  required: 'Enter surname and first name.',
  pastedFullName: 'Full name split into parts.',
}

/** Splits a pasted full name ("Прізвище Ім’я По батькові" or "Прізвище Ім’я") into structured parts. */
export function splitUkrainianFullName(raw: string): UkrainianNameValue | null {
  const cleaned = raw.replace(/[,;\t\r\n]+/g, ' ').trim().replace(/\s+/g, ' ')
  if (!cleaned) return null
  const parts = cleaned.split(' ').filter(Boolean)
  if (parts.length < 2) return null
  return {
    surname: parts[0]!,
    firstName: parts[1]!,
    patronymic: parts.slice(2).join(' '),
  }
}

function normalizeName(input: Partial<UkrainianNameValue> | undefined): UkrainianNameValue {
  return {
    surname: input?.surname ?? '',
    firstName: input?.firstName ?? '',
    patronymic: input?.patronymic ?? '',
  }
}

/** Structured Ukrainian name field (surname, first name, optional patronymic) with paste splitting. */
export class UkrainianNameFieldState {
  noValidate = false
  private options: UkrainianNameFieldOptions
  private readonly id: string
  private internalValue: UkrainianNameValue
  private status = ''
  private touched = false

  constructor(id: string, options: UkrainianNameFieldOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = normalizeName(options.defaultValue)
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): UkrainianNameFieldLabels { return { ...defaultLabels, ...this.options.labels } }

  get value(): UkrainianNameValue {
    return this.options.value !== undefined ? normalizeName(this.options.value) : { ...this.internalValue }
  }

  sync(options: UkrainianNameFieldOptions): void {
    this.options = options
  }

  setValue(value: Partial<UkrainianNameValue>): void {
    this.internalValue = normalizeName(value)
  }

  updatePart(part: keyof UkrainianNameValue, text: string): { changed: boolean; value: UkrainianNameValue } {
    if (this.locked) return { changed: false, value: this.value }
    const current = this.value
    if (current[part] === text) return { changed: false, value: current }
    const next: UkrainianNameValue = { ...current, [part]: text }
    if (this.options.value === undefined) this.internalValue = next
    return { changed: true, value: next }
  }

  pasteFullName(raw: string): { changed: boolean; handled: boolean; value: UkrainianNameValue } {
    if (this.locked) return { changed: false, handled: false, value: this.value }
    const split = splitUkrainianFullName(raw)
    if (!split) return { changed: false, handled: false, value: this.value }
    if (this.options.value === undefined) this.internalValue = split
    this.status = this.labels.pastedFullName
    return { changed: true, handled: true, value: split }
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    this.internalValue = normalizeName(this.options.defaultValue)
    this.status = ''
    this.touched = false
  }

  get view(): UkrainianNameFieldView {
    const {
      name, patronymicRequired = false, label, ariaLabel, ariaLabelledby,
      ariaDescribedby, description, errorMessage, required, disabled,
    } = this.options
    const labels = this.labels
    const value = this.value
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const partName = (part: keyof UkrainianNameValue) => (name ? `${name}[${part}]` : part)

    const parts: UkrainianNamePartView[] = [
      {
        key: 'surname',
        id: `${this.id}-surname`,
        name: partName('surname'),
        label: labels.surname,
        value: value.surname,
        autocomplete: 'family-name',
        required: !!required && !disabled,
        hint: undefined,
      },
      {
        key: 'firstName',
        id: `${this.id}-firstName`,
        name: partName('firstName'),
        label: labels.firstName,
        value: value.firstName,
        autocomplete: 'given-name',
        required: !!required && !disabled,
        hint: undefined,
      },
      {
        key: 'patronymic',
        id: `${this.id}-patronymic`,
        name: partName('patronymic'),
        label: labels.patronymic,
        value: value.patronymic,
        autocomplete: 'additional-name',
        required: !!patronymicRequired && !disabled,
        hint: patronymicRequired ? undefined : labels.patronymicHint,
      },
    ]

    const missing = required && !this.locked && (!value.surname.trim() || !value.firstName.trim())
      ? labels.required
      : ''
    const error = errorMessage || (this.touched || behavior === 'aria' ? missing : '')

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
      status: this.status,
    }
  }
}

export function syncUkrainianNameField(root: HTMLElement, view: UkrainianNameFieldView): void {
  for (const part of view.parts) {
    const input = root.querySelector<HTMLInputElement>(`.uk-name-input[data-name-part="${part.key}"]`)
    if (input && input.value !== part.value) input.value = part.value
  }
}

export interface UkrainianNameFieldBinding {
  onValueChange(value: UkrainianNameValue): void
  render(): void
}

export function connectUkrainianNameField(
  root: HTMLElement,
  state: UkrainianNameFieldState,
  binding: UkrainianNameFieldBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events

  const finish = (change?: { changed: boolean; value: UkrainianNameValue }) => {
    syncUkrainianNameField(root, state.view)
    if (change?.changed) binding.onValueChange(change.value)
    binding.render()
  }

  root.addEventListener('input', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('uk-name-input')) return
    const part = target.dataset.namePart as keyof UkrainianNameValue | undefined
    if (!part) return
    finish(state.updatePart(part, target.value))
  }, { signal })

  root.addEventListener('paste', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('uk-name-input')) return
    const pasted = event.clipboardData?.getData('text')
    if (!pasted) return
    const res = state.pasteFullName(pasted)
    if (res.handled) {
      event.preventDefault()
      finish(res)
    }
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

  syncUkrainianNameField(root, state.view)
  return () => events.abort()
}
