import { mergeAriaIds } from './a11y.js'
import { connectEditSettling, PendingEdit } from './field-edit.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { englishI18n, labelTable } from './i18n/labels.js'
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
  /** `{min}` is the smallest number of characters. */
  tooShort: string
  /** `{max}` is the largest number of characters. */
  tooLong: string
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

const passwordFieldLabels = /* @__PURE__ */ labelTable<PasswordFieldLabels>(({ t }) => ({
  field: t('passwordField.field', 'Password'),
  show: t('passwordField.show', 'Show password'),
  hide: t('passwordField.hide', 'Hide password'),
  shownStatus: t('passwordField.shownStatus', 'Password shown.'),
  hiddenStatus: t('passwordField.hiddenStatus', 'Password hidden.'),
  rulesHeading: t('passwordField.rulesHeading', 'Password requirements'),
  ruleMet: t('passwordField.ruleMet', 'Met'),
  ruleUnmet: t('passwordField.ruleUnmet', 'Not met'),
  required: t('passwordField.required', 'Enter a password.'),
  rulesIncomplete: t('passwordField.rulesIncomplete', 'Password does not meet every requirement.'),
  tooShort: t('passwordField.tooShort', 'Use at least {min} characters.'),
  tooLong: t('passwordField.tooLong', 'Use at most {max} characters.'),
}))

/** Letters as people count them: `ї` is one, typed with one key or two, and so is an emoji. */
const countCharacters = (value: string) => [...value.normalize('NFC')].length

/** Builds standard verifiable password length rules (no unprovable strength labels). */
export function createPasswordRules(options: {
  minLength?: number
  maxLength?: number
  disallowEdgeSpaces?: boolean
  /** Language of the rule texts. Default: English. */
  i18n?: I18nContextValue
} = {}): PasswordRule[] {
  const { t } = options.i18n ?? englishI18n
  const rules: PasswordRule[] = []
  const min = options.minLength ?? 12
  if (min > 0) {
    rules.push({
      id: 'min-length',
      label: t('passwordField.ruleMinLength', 'At least {min} characters', { min }),
      test: value => countCharacters(value) >= min,
    })
  }
  if (options.maxLength !== undefined && options.maxLength > 0) {
    const max = options.maxLength
    rules.push({
      id: 'max-length',
      label: t('passwordField.ruleMaxLength', 'At most {max} characters', { max }),
      test: value => countCharacters(value) <= max,
    })
  }
  if (options.disallowEdgeSpaces) {
    rules.push({
      id: 'edge-spaces',
      label: t('passwordField.ruleEdgeSpaces', 'No leading or trailing spaces'),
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
  private readonly edit: PendingEdit<string>

  constructor(id: string, options: PasswordFieldOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = options.defaultValue ?? ''
    this.edit = new PendingEdit(options.value)
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): PasswordFieldLabels { return passwordFieldLabels(this.options.labels, this.options.i18n) }

  get value(): string {
    return this.options.value !== undefined ? this.edit.read(this.options.value) : this.internalValue
  }

  sync(options: PasswordFieldOptions): void {
    this.options = options
    this.edit.sync(options.value)
  }

  setValue(value: string): void {
    this.internalValue = value
  }

  input(text: string): { changed: boolean; value: string } {
    if (this.locked) return { changed: false, value: this.value }
    if (text === this.value) return { changed: false, value: this.value }
    if (this.options.value === undefined) this.internalValue = text
    else this.edit.request(text)
    return { changed: true, value: text }
  }

  /** Forgets an edit that the owner did not accept. Returns true when there was one. */
  dropEdit(): boolean { return this.edit.drop() }

  /** Covers a shown password, so that nobody reads it while the form is sent and browsers do not store it as text. */
  hide(): boolean {
    const shown = this.revealed
    this.revealed = false
    this.status = ''
    return shown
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
    this.edit.drop()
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

    const length = countCharacters(value)
    const missing = required && !this.locked && !value ? labels.required : ''
    let problem = missing
    if (!this.locked && value) {
      if (ruleViews.some(rule => !rule.met)) problem = labels.rulesIncomplete
      else if (minLength !== undefined && length < minLength) problem = labels.tooShort.replace('{min}', String(minLength))
      else if (maxLength !== undefined && length > maxLength) problem = labels.tooLong.replace('{max}', String(maxLength))
    }
    const error = errorMessage || (this.touched || behavior === 'aria' ? problem : '')
    const customValidity = behavior === 'native' ? problem : ''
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

/**
 * Sets the live value. Adapters must not render it: a `value` attribute would put the password into the page source,
 * where browser extensions and page snapshots read it.
 */
export function syncPasswordField(root: HTMLElement, view: PasswordFieldView): void {
  const input = root.querySelector<HTMLInputElement>('.password-field-input')
  if (!input) return
  if (input.type !== view.inputType) {
    // Browsers move the caret when the type changes.
    const { selectionStart, selectionEnd } = input
    input.type = view.inputType
    input.setSelectionRange(selectionStart, selectionEnd)
  }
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

  const settleEdit = connectEditSettling(signal, () => { if (state.dropEdit()) finish() })

  root.closest('form')?.addEventListener('submit', () => { if (state.hide()) finish() }, { signal })

  root.addEventListener('input', event => {
    if (!(event.target instanceof HTMLInputElement) || !event.target.classList.contains('password-field-input')) return
    finish(state.input(event.target.value))
    settleEdit()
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
