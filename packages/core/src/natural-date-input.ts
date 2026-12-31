import { mergeAriaIds } from './a11y.js'
import { dateLocale, dateValidation, parseDateValue } from './date.js'
import type { DateConstraints } from './date.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import { LiveStatus } from './live-status.js'
import type { I18nContextValue } from './i18n/context.js'
import { formatNaturalDate, parseNaturalDate } from './natural-date.js'
import type { NaturalDateMatch } from './natural-date.js'
import type { ValidationBehavior } from './types.js'

/** Every string the component adds. Replace them to translate the control. */
export interface NaturalDateInputLabels {
  /** Name of the field when the application supplies none. */
  field: string
  /** Label of the button that confirms the interpreted date. */
  accept: string
  /** Accessible name of the clear button. */
  clear: string
  /** Visible preview line shown before the user accepts the interpreted date. */
  interpreted: (formatted: string, iso: string) => string
  /** Keyboard hint shown beside the preview. */
  hint: string
  /** Polite announcement after a date is accepted. */
  accepted: (formatted: string, iso: string) => string
  /** Polite announcement after the date is cleared. */
  cleared: string
  required: string
  invalid: string
  /** Problem with a date before `min`. */
  beforeMin: (min: string) => string
  /** Problem with a date after `max`. */
  afterMax: (max: string) => string
  /** Problem with a date in `unavailableDates` or refused by `isDateUnavailable`. */
  unavailable: string
  /** Validation message when the user leaves the field with an unconfirmed interpretation. */
  unaccepted: string
}

export interface NaturalDateInputOptions extends DateConstraints {
  /** Controlled ISO date (`YYYY-MM-DD`), or an empty string. */
  value?: string
  /** Initial uncontrolled ISO date (`YYYY-MM-DD`). */
  defaultValue?: string
  /** Locale for formatting previews and resolving ambiguous dates. */
  locale?: string
  i18n?: I18nContextValue
  /** Reference "today" date (`YYYY-MM-DD`) for relative expressions like `"tomorrow"` or `"завтра"`. */
  referenceDate?: string
  /** When a year is omitted (e.g. `"15 січня"`), pick the next upcoming occurrence. */
  preferFuture?: boolean
  /** Shows a clear button when the field has text or a committed value. */
  clearable?: boolean
  labels?: Partial<NaturalDateInputLabels>
  label?: string
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  description?: string
  errorMessage?: string
  validationBehavior?: ValidationBehavior
}

export interface NaturalDatePendingView {
  iso: string
  formatted: string
  /** Human-readable preview text, such as `"Interpreted as Saturday, December 26, 2026"`. */
  label: string
  /** Constraint problem (min/max/unavailable) preventing acceptance, or empty when valid. */
  problem: string
  canAccept: boolean
}

/** Everything an adapter renders. Live DOM values and validity are applied by `syncNaturalDateInput`. */
export interface NaturalDateInputView {
  /** Live input text: the user's draft while typing, otherwise the formatted accepted date. */
  text: string
  /** Committed canonical ISO date (`YYYY-MM-DD`) submitted by the form, or empty string. */
  value: string
  /** Visible interpretation shown before acceptance. Undefined when settled or unrecognized. */
  pending: NaturalDatePendingView | undefined
  acceptLabel: string
  hint: string
  showClear: boolean
  clearLabel: string
  inputLabel: string | undefined
  describedBy: string | undefined
  error: string
  /** Message for `setCustomValidity`. Empty when valid or when validation is ARIA-only. */
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  /** Polite screen-reader announcement: the interpretation while typing, then the result. */
  status: string
}

const defaultLabels: NaturalDateInputLabels = {
  field: 'Date',
  accept: 'Accept',
  clear: 'Clear date',
  interpreted: formatted => `Interpreted as ${formatted}`,
  hint: 'Press Enter or Accept to confirm',
  accepted: formatted => `Date set to ${formatted}`,
  cleared: 'Date cleared',
  required: 'Please enter a date.',
  invalid: 'Could not understand this date. Try "tomorrow", "15 Jan", or "2026-01-15".',
  beforeMin: min => `Date must be on or after ${min}.`,
  afterMax: max => `Date must be on or before ${max}.`,
  unavailable: 'This date is unavailable. Choose another date.',
  unaccepted: 'Press Enter or Accept to confirm the interpreted date.',
}

function normalizeIso(value: string | undefined): string {
  if (!value) return ''
  const parsed = parseDateValue(value)
  return parsed ? value.slice(0, 10) : ''
}

/**
 * Natural-language date input state shared by every adapter.
 * Typing produces a visible interpretation in `view.pending` without mutating the committed `value`
 * until the user explicitly accepts it with Enter or the Accept button.
 */
export class NaturalDateInputState {
  /** True while the owning form has `novalidate`. */
  noValidate = false
  /** The interpretation changes with every letter, so it is spoken at most once a second. */
  readonly live = new LiveStatus()
  private options: NaturalDateInputOptions
  private internalValue: string
  private lastRawValue: string
  private draft: string | undefined
  private requested: string | undefined
  private touched = false
  /** The result of the last action. It is spoken at once, before any interpretation. */
  private status = ''

  constructor(readonly id: string, options: NaturalDateInputOptions = {}) {
    this.options = options
    this.internalValue = normalizeIso(options.defaultValue)
    this.lastRawValue = this.rawValue
  }

  private get rawValue(): string { return this.options.value ?? this.internalValue }
  private get locale(): string { return dateLocale(this.options.locale ?? this.options.i18n?.locale) }
  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): NaturalDateInputLabels {
    const i18n = this.options.i18n
    const base: NaturalDateInputLabels = i18n
      ? {
          field: i18n.t('naturalDate.field', defaultLabels.field),
          accept: i18n.t('naturalDate.accept', defaultLabels.accept),
          clear: i18n.t('naturalDate.clear', defaultLabels.clear),
          interpreted: formatted => i18n.t('naturalDate.interpreted', 'Interpreted as {formatted}', { formatted }),
          hint: i18n.t('naturalDate.hint', defaultLabels.hint),
          accepted: formatted => i18n.t('naturalDate.accepted', 'Date set to {formatted}', { formatted }),
          cleared: i18n.t('naturalDate.cleared', defaultLabels.cleared),
          required: i18n.t('naturalDate.required', defaultLabels.required),
          invalid: i18n.t('naturalDate.invalid', defaultLabels.invalid),
          beforeMin: min => i18n.t('naturalDate.beforeMin', 'Date must be on or after {min}.', { min }),
          afterMax: max => i18n.t('naturalDate.afterMax', 'Date must be on or before {max}.', { max }),
          unavailable: i18n.t('naturalDate.unavailable', defaultLabels.unavailable),
          unaccepted: i18n.t('naturalDate.unaccepted', defaultLabels.unaccepted),
        }
      : defaultLabels
    return { ...base, ...this.options.labels }
  }

  /** Committed canonical ISO value (`YYYY-MM-DD`) or empty string. */
  get value(): string { return normalizeIso(this.rawValue) }

  /** True while the text differs from the accepted date. */
  get hasDraft(): boolean { return this.draft !== undefined }

  private format(iso: string): string {
    return iso ? formatNaturalDate(iso, this.locale) : ''
  }

  private parse(text: string): NaturalDateMatch | undefined {
    return parseNaturalDate(text, {
      locale: this.locale,
      referenceDate: this.options.referenceDate,
      preferFuture: this.options.preferFuture,
    })
  }

  private constraintProblem(iso: string): string {
    const { min, max, unavailableDates, isDateUnavailable } = this.options
    const { labels } = this
    if (min && dateValidation(iso, { min })) return labels.beforeMin(min)
    if (max && dateValidation(iso, { max })) return labels.afterMax(max)
    return dateValidation(iso, { unavailableDates, isDateUnavailable }) && labels.unavailable
  }

  sync(options: NaturalDateInputOptions): void {
    this.options = options
    if (this.rawValue !== this.lastRawValue) {
      this.draft = undefined
      this.requested = undefined
      this.lastRawValue = this.rawValue
    } else if (this.requested !== undefined && this.value === this.requested) {
      this.draft = undefined
      this.requested = undefined
    }
  }

  /** Replaces the uncontrolled value from code. */
  setValue(value: string): void {
    const normalized = normalizeIso(value)
    this.internalValue = normalized
    this.draft = undefined
    this.requested = undefined
    this.lastRawValue = this.rawValue
  }

  reset(): void {
    this.internalValue = normalizeIso(this.options.defaultValue)
    this.draft = undefined
    this.requested = undefined
    this.touched = false
    this.status = ''
    this.lastRawValue = this.rawValue
  }

  showValidation(): void { this.touched = true }

  /** Records live text input. Updates the visible interpretation without accepting it yet. */
  input(text: string): void {
    if (this.locked) return
    // Undoing an edit brings the accepted date back, in any language.
    this.draft = text === this.format(this.value) ? undefined : text
    // Half-typed text is not an error yet. Leaving the field or pressing Enter checks it.
    this.touched = false
    this.status = ''
  }

  /**
   * Accepts the current visible interpretation (or clears when the draft is empty).
   * Returns `{ changed, value }` when a value change is requested.
   */
  accept(): { accepted: boolean; value?: string } {
    if (this.locked) return { accepted: false }
    if (this.draft === undefined) return { accepted: false }
    const trimmed = this.draft.trim()
    if (!trimmed) {
      return this.clear()
    }
    const parsed = this.parse(trimmed)
    if (!parsed) {
      this.touched = true
      return { accepted: false }
    }
    const problem = this.constraintProblem(parsed.iso)
    if (problem) {
      this.touched = true
      return { accepted: false }
    }
    const labels = this.labels
    const previous = this.value
    this.status = labels.accepted(parsed.formatted, parsed.iso)
    this.touched = false
    if (this.options.value === undefined) {
      this.internalValue = parsed.iso
      this.lastRawValue = parsed.iso
      this.draft = undefined
      return { accepted: true, value: parsed.iso !== previous ? parsed.iso : undefined }
    }
    if (parsed.iso === previous) {
      this.draft = undefined
      return { accepted: true }
    }
    this.requested = parsed.iso
    return { accepted: true, value: parsed.iso }
  }

  /** Cancels an unaccepted draft and restores the last accepted display text. */
  cancel(): void {
    this.draft = undefined
    this.requested = undefined
    this.touched = false
    this.status = ''
  }

  /** Clears both the draft and committed value. */
  clear(): { accepted: boolean; value?: string } {
    if (this.locked) return { accepted: false }
    const previous = this.value
    const hadText = Boolean(this.draft || previous)
    if (!hadText) return { accepted: false }
    this.status = this.labels.cleared
    if (this.options.value === undefined) {
      this.internalValue = ''
      this.lastRawValue = ''
      this.draft = undefined
      return { accepted: true, value: previous ? '' : undefined }
    }
    this.draft = ''
    if (!previous) {
      this.draft = undefined
      return { accepted: true }
    }
    this.requested = ''
    return { accepted: true, value: '' }
  }

  /** Called when focus leaves the field. Clears if the user emptied the input; never silently accepts unconfirmed text. */
  leave(): { value?: string } {
    this.touched = true
    if (this.draft !== undefined && !this.draft.trim()) {
      const result = this.clear()
      return { value: result.value }
    }
    return {}
  }

  private get pending(): NaturalDatePendingView | undefined {
    const text = this.locked ? '' : this.draft?.trim()
    const parsed = text ? this.parse(text) : undefined
    if (!parsed) return undefined
    const problem = this.constraintProblem(parsed.iso)
    const label = this.labels.interpreted(parsed.formatted, parsed.iso)
    return { iso: parsed.iso, formatted: parsed.formatted, label, problem, canAccept: !problem }
  }

  private announcement(pending: NaturalDatePendingView | undefined): string {
    return this.status || (pending ? `${pending.label}. ${pending.problem || this.labels.hint}` : '')
  }

  /** Gives the newest text to the live region. Call before a render. */
  speak(): void {
    if (this.status && this.status !== this.live.current) this.live.clear()
    this.live.say(this.announcement(this.pending))
  }

  get view(): NaturalDateInputView {
    const { label, ariaLabel, ariaLabelledby, ariaDescribedby, description, errorMessage, required, clearable } = this.options
    const labels = this.labels
    const acceptedIso = this.value
    const displayText = this.draft !== undefined ? this.draft : this.format(acceptedIso)
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const hasDraft = this.draft !== undefined
    const trimmedDraft = hasDraft ? this.draft!.trim() : ''

    const { pending } = this
    let problem = ''

    if (!this.locked) {
      if (hasDraft) {
        if (!trimmedDraft) {
          if (required) problem = labels.required
        } else {
          problem = pending ? pending.problem || labels.unaccepted : labels.invalid
        }
      } else if (!acceptedIso) {
        if (required) problem = labels.required
      } else {
        problem = this.constraintProblem(acceptedIso)
      }
    }

    const error = errorMessage || (this.touched || (behavior === 'aria' && !hasDraft) ? problem : '')
    const showClear = Boolean(clearable) && Boolean(displayText || acceptedIso) && !this.locked

    return {
      text: displayText,
      value: acceptedIso,
      pending,
      acceptLabel: labels.accept,
      hint: labels.hint,
      showClear,
      clearLabel: labels.clear,
      inputLabel: ariaLabelledby || (label && !ariaLabel) ? undefined : ariaLabel || labels.field,
      describedBy: mergeAriaIds(
        ariaDescribedby,
        pending ? `${this.id}-preview` : undefined,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      customValidity: behavior === 'native' ? problem : '',
      behavior,
      locked: this.locked,
      status: this.live.text(this.announcement(pending)),
    }
  }
}

/** Applies live control values and native validity after a render. */
export function syncNaturalDateInput(root: HTMLElement, view: NaturalDateInputView): void {
  const hidden = root.querySelector<HTMLInputElement>('.natural-date-input-value')
  if (hidden && hidden.value !== view.value) hidden.value = view.value
  const input = root.querySelector<HTMLInputElement>('.natural-date-input-field')
  if (input) {
    if (input.value !== view.text) input.value = view.text
    input.setCustomValidity(view.customValidity)
  }
}

export interface NaturalDateInputBinding {
  /** Reports an accepted ISO date (`YYYY-MM-DD`) or `''` when cleared. Native form values are already up to date. */
  onValueChange(value: string): void
  /** Renders `state.view` again. */
  render(): void
}

/** Connects the native controls inside `root` to `NaturalDateInputState`. Returns cleanup. */
export function connectNaturalDateInput(
  root: HTMLElement,
  state: NaturalDateInputState,
  binding: NaturalDateInputBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events

  state.live.release = binding.render
  const update = (nextValue?: string) => {
    state.speak()
    syncNaturalDateInput(root, state.view)
    if (nextValue !== undefined) binding.onValueChange(nextValue)
    binding.render()
  }

  const inputEl = () => root.querySelector<HTMLInputElement>('.natural-date-input-field')
  const isInput = (target: EventTarget | null): target is HTMLInputElement =>
    target instanceof HTMLInputElement && target.classList.contains('natural-date-input-field')

  root.addEventListener('input', event => {
    if (!isInput(event.target)) return
    state.input(event.target.value)
    update()
  }, { signal })

  root.addEventListener('keydown', event => {
    if (!isInput(event.target) || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === 'Enter') {
      // With nothing to confirm, Enter submits the form as in any text field.
      if (!state.hasDraft) return
      event.preventDefault()
      update(state.accept().value)
    } else if (event.key === 'Escape' && state.hasDraft) {
      event.preventDefault()
      state.cancel()
      update()
    }
  }, { signal })

  root.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    const acceptButton = event.target.closest<HTMLButtonElement>('[data-natural-date-accept]')
    if (acceptButton && root.contains(acceptButton) && !acceptButton.disabled) {
      const result = state.accept()
      update(result.value)
      inputEl()?.focus()
      return
    }
    const clearButton = event.target.closest<HTMLButtonElement>('[data-natural-date-clear]')
    if (clearButton && root.contains(clearButton) && !clearButton.disabled) {
      const result = state.clear()
      update(result.value)
      inputEl()?.focus()
    }
  }, { signal })

  connectFieldLifecycle(root, signal, {
    leave: () => {
      const result = state.leave()
      update(result.value)
    },
    invalid: () => {
      state.showValidation()
      update()
    },
    reset: () => {
      state.reset()
      update()
    },
    noValidateChange: noValidate => {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      update()
    },
  })

  return () => {
    events.abort()
    state.live.clear()
  }
}
