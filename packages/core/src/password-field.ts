import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { ValidationBehavior } from './types.js'

export type PasswordPurpose = 'current-password' | 'new-password'

export interface PasswordRule {
  id: string
  label: string
  test: (value: string) => boolean
}

export interface PasswordFieldLabels {
  field: string
  show: string
  hide: string
  shownStatus: string
  hiddenStatus: string
  rulesHeading: string
  ruleMet: string
  ruleUnmet: string
  required: string
  rulesIncomplete: string
}

export interface PasswordFieldOptions {
  value?: string
  defaultValue?: string
  /** Sets the native `autocomplete` attribute (`current-password` or `new-password`). */
  purpose?: PasswordPurpose
  /** Explicit `autocomplete` override when needed. */
  autocomplete?: string
  /** Verifiable rules displayed as a checklist. No unprovable strength score is claimed. */
  rules?: readonly PasswordRule[]
  minLength?: number
  maxLength?: number
  labels?: Partial<PasswordFieldLabels>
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

export interface PasswordRuleView {
  id: string
  label: string
  met: boolean
  stateText: string
}

export interface PasswordFieldView {
  value: string
  revealed: boolean
  inputType: 'password' | 'text'
  autocomplete: string
  toggleLabel: string
  rules: PasswordRuleView[]
  rulesHeading: string
  inputLabel: string | undefined
  describedBy: string | undefined
  error: string
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  status: string
}

const defaultLabels: PasswordFieldLabels = {
  field: 'Password',
  show: 'Show password',
  hide: 'Hide password',
  shownStatus: 'Password shown.',
  hiddenStatus: 'Password hidden.',
  rulesHeading: 'Password requirements',
  ruleMet: 'Met',
  ruleUnmet: 'Not met',
  required: 'Enter a password.',
  rulesIncomplete: 'Password does not meet every requirement.',
}

/** Builds standard verifiable password length rules (no unprovable strength labels). */
export function createPasswordRules(options: {
  minLength?: number
  maxLength?: number
  disallowEdgeSpaces?: boolean
} = {}): PasswordRule[] {
  const rules: PasswordRule[] = []
  const min = options.minLength ?? 12
  if (min > 0) {
    rules.push({
      id: 'min-length',
      label: `At least ${min} characters`,
      test: value => [...value].length >= min,
    })
  }
  if (options.maxLength !== undefined && options.maxLength > 0) {
    const max = options.maxLength
    rules.push({
      id: 'max-length',
      label: `At most ${max} characters`,
      test: value => [...value].length <= max,
    })
  }
  if (options.disallowEdgeSpaces) {
    rules.push({
      id: 'edge-spaces',
      label: 'No leading or trailing spaces',
      test: value => value.length > 0 && value === value.trim(),
    })
  }
  return rules
}

/** Password field state with visibility toggle, verifiable rule checklist, and native form validation. */
export class PasswordFieldState {
  noValidate = false
  private options: PasswordFieldOptions
  private readonly id: string
  private internalValue: string
  private revealed = false
  private status = ''
  private touched = false

  constructor(id: string, options: PasswordFieldOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = options.defaultValue ?? ''
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): PasswordFieldLabels { return { ...defaultLabels, ...this.options.labels } }

  get value(): string {
    return this.options.value !== undefined ? this.options.value : this.internalValue
  }

  sync(options: PasswordFieldOptions): void {
    this.options = options
  }

  setValue(value: string): void {
    this.internalValue = value
  }

  input(text: string): { changed: boolean; value: string } {
    if (this.locked) return { changed: false, value: this.value }
    if (text === this.value) return { changed: false, value: this.value }
    if (this.options.value === undefined) this.internalValue = text
    return { changed: true, value: text }
  }

  toggleReveal(): void {
    if (this.options.disabled) return
    this.revealed = !this.revealed
    this.status = this.revealed ? this.labels.shownStatus : this.labels.hiddenStatus
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    this.internalValue = this.options.defaultValue ?? ''
    this.revealed = false
    this.status = ''
    this.touched = false
  }

  get view(): PasswordFieldView {
    const {
      purpose = 'current-password', autocomplete, rules = [], minLength, maxLength,
      label, ariaLabel, ariaLabelledby, ariaDescribedby, description, errorMessage, required,
    } = this.options
    const labels = this.labels
    const value = this.value
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const ruleViews: PasswordRuleView[] = rules.map(rule => {
      const met = rule.test(value)
      return {
        id: rule.id,
        label: rule.label,
        met,
        stateText: met ? labels.ruleMet : labels.ruleUnmet,
      }
    })

    const hasUnmetRule = value.length > 0 && ruleViews.some(r => !r.met)
    const tooShort = value.length > 0 && minLength !== undefined && [...value].length < minLength
    const tooLong = maxLength !== undefined && [...value].length > maxLength
    const missing = required && !this.locked && value.length === 0 ? labels.required : ''
    const ruleProblem = !this.locked && (hasUnmetRule || tooShort || tooLong) ? labels.rulesIncomplete : ''
    const problem = missing || ruleProblem
    const error = errorMessage || (this.touched || behavior === 'aria' ? problem : '')
    const customValidity = behavior === 'native' ? (ruleProblem || missing) : ''
    const fieldName = ariaLabel || label

    return {
      value,
      revealed: this.revealed,
      inputType: this.revealed ? 'text' : 'password',
      autocomplete: autocomplete || purpose,
      toggleLabel: this.revealed ? labels.hide : labels.show,
      rules: ruleViews,
      rulesHeading: labels.rulesHeading,
      inputLabel: ariaLabelledby || (label && !ariaLabel) ? undefined : fieldName || labels.field,
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        ruleViews.length > 0 ? `${this.id}-rules` : undefined,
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

export function syncPasswordField(root: HTMLElement, view: PasswordFieldView): void {
  const input = root.querySelector<HTMLInputElement>('.password-field-input')
  if (!input) return
  if (input.value !== view.value) input.value = view.value
  input.setCustomValidity(view.customValidity)
}

export interface PasswordFieldBinding {
  onValueChange(value: string): void
  render(): void
}

export function connectPasswordField(
  root: HTMLElement,
  state: PasswordFieldState,
  binding: PasswordFieldBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events

  const finish = (change?: { changed: boolean; value: string }) => {
    syncPasswordField(root, state.view)
    if (change?.changed) binding.onValueChange(change.value)
    binding.render()
  }

  root.addEventListener('input', event => {
    if (!(event.target instanceof HTMLInputElement) || !event.target.classList.contains('password-field-input')) return
    finish(state.input(event.target.value))
  }, { signal })

  root.addEventListener('click', event => {
    const toggle = event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>('.password-field-toggle')
      : null
    if (!toggle || !root.contains(toggle) || toggle.disabled) return
    state.toggleReveal()
    finish()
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

  syncPasswordField(root, state.view)
  return () => events.abort()
}
