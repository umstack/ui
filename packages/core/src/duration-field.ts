import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { mergeAriaIds } from './a11y.js'
import { isRtl } from './direction.js'
import { formatDurationText, formatIsoDuration, normalizeDurationInput, parseDurationText, splitDurationMinutes } from './duration.js'
import { connectFieldLifecycle, redirectProxyFocus } from './field-lifecycle.js'
import type { ValidationBehavior } from './types.js'

/** Every string the duration field adds. Replace them to translate the control. */
export interface DurationFieldLabels {
  field: string
  hours: string
  minutes: string
  hoursUnit: string
  minutesUnit: string
  increase: string
  decrease: string
  clear: string
  cleared: string
  required: string
  invalid: string
  /** Shown for a stored value that is not a whole number of minutes. `{value}` is that value. */
  unreadable: string
  zero: string
  min: string
  max: string
}

export interface DurationFieldOptions {
  /** Controlled ISO 8601 duration (`PT1H30M`) or empty string. */
  value?: string
  defaultValue?: string
  /** Optional controlled value in whole minutes (`null` for empty). Ignored when `value` is provided. */
  minutes?: number | null
  defaultMinutes?: number | null
  /** Minimum duration as ISO 8601 string or whole minutes (default `0`). */
  min?: string | number
  /** Maximum duration as ISO 8601 string or whole minutes. */
  max?: string | number
  /** Minute increment for stepper buttons and minute arrows (default `1`). */
  step?: number
  /** Whether zero duration (`PT0M` / `0`) is valid (default `true`). */
  allowZero?: boolean
  clearable?: boolean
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
  labels?: Partial<DurationFieldLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

export interface DurationFieldChange {
  changed: boolean
  value: string
  minutes: number | null
}

export interface DurationFieldView {
  value: string
  minutes: number | null
  minutesText: string
  hoursText: string
  minutesPartText: string
  hoursValue: number
  minutesValue: number
  hoursLabel: string
  minutesLabel: string
  hoursUnit: string
  minutesUnit: string
  increaseLabel: string
  decreaseLabel: string
  clearLabel: string
  canClear: boolean
  groupLabel: string | undefined
  describedBy: string | undefined
  error: string
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  status: string
}

export interface DurationFieldBinding {
  onValueChange(value: string, minutes: number | null): void
  onMinutesChange?(minutes: number | null): void
  render(): void
}

const durationFieldLabels = /* @__PURE__ */ labelTable<DurationFieldLabels>(({ t }) => ({
  field: t('durationField.field', 'Duration'),
  hours: t('durationField.hours', 'Hours'),
  minutes: t('durationField.minutes', 'Minutes'),
  hoursUnit: t('durationField.hoursUnit', 'h'),
  minutesUnit: t('durationField.minutesUnit', 'm'),
  increase: t('durationField.increase', 'Increase duration'),
  decrease: t('durationField.decrease', 'Decrease duration'),
  clear: t('durationField.clear', 'Clear duration'),
  cleared: t('durationField.cleared', 'Duration cleared.'),
  required: t('durationField.required', 'Enter a duration.'),
  invalid: t('durationField.invalid', 'Enter a valid duration.'),
  unreadable: t('durationField.unreadable', 'The value {value} is not a duration in whole minutes. Enter the duration again.'),
  zero: t('durationField.zero', 'Duration must be greater than zero.'),
  min: t('durationField.min', 'Duration must be at least {min}.'),
  max: t('durationField.max', 'Duration must be at most {max}.'),
}))

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (token, name: string) => values[name] ?? token)
}

type DurationSource = string | number | null | undefined

/** Reads an owner's value. `unreadable` holds a value that is there but is not a whole number of minutes. */
function readDuration(source: DurationSource): { minutes: number | null; unreadable?: string } {
  if (source === undefined || source === null || source === '') return { minutes: null }
  const minutes = normalizeDurationInput(source)
  return minutes === undefined ? { minutes: null, unreadable: String(source) } : { minutes }
}

/** Hours-and-minutes duration state shared by every adapter, synced as ISO 8601 and total minutes. */
export class DurationFieldState {
  noValidate = false
  private readonly id: string
  private options: DurationFieldOptions
  private stored: DurationSource
  /** Both texts as they are on screen while the person types, so a change of one never rewrites the other. */
  private drafts: { hours: string; minutes: string } | undefined
  private draftInvalid = false
  /** Minutes the owner was last asked for. `undefined` when there is no open request. */
  private requested: number | null | undefined
  private touched = false
  private status = ''

  constructor(id: string, options: DurationFieldOptions = {}) {
    this.id = id
    this.options = options
    this.stored = options.defaultValue ?? options.defaultMinutes
  }

  private get controlled() { return this.options.value !== undefined || this.options.minutes !== undefined }
  private get locked() { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): DurationFieldLabels { return durationFieldLabels(this.options.labels, this.options.i18n) }
  private get stepSize(): number {
    const step = this.options.step
    return step && Number.isInteger(step) && step > 0 ? step : 1
  }
  private get reading() { return readDuration(this.controlled ? this.options.value ?? this.options.minutes : this.stored) }

  get minutes(): number | null { return this.draftInvalid ? null : this.reading.minutes }
  get value(): string {
    const { minutes } = this
    return minutes === null ? '' : formatIsoDuration(minutes)
  }

  sync(options: DurationFieldOptions): void {
    const { value, minutes } = this.options
    this.options = options
    if (options.value === value && options.minutes === minutes) return
    // The owner accepting a request is not a new value: text still being typed stays.
    if (!this.controlled || this.reading.unreadable || this.reading.minutes !== this.requested) this.dropDrafts()
    this.requested = undefined
  }

  setValue(value: string): void { this.store(value) }
  setMinutes(minutes: number | null): void { this.store(minutes) }

  /** Text typed or pasted into one of the inputs. Either input also takes a whole duration, such as `1:30` or `1h 30m`. */
  inputPart(part: 'hours' | 'minutes', raw: string): DurationFieldChange {
    if (this.locked) return this.noChange()
    const before = this.minutes
    this.drafts = { ...(this.drafts ?? this.partTexts()), [part]: raw }
    const hours = this.drafts.hours.trim()
    const minutes = this.drafts.minutes.trim()
    let next: number | null | undefined
    if (!hours && !minutes) next = null
    else if (/^\d*$/.test(hours) && /^\d*$/.test(minutes)) next = normalizeDurationInput(Number(hours) * 60 + Number(minutes))
    else next = /^\d*$/.test(raw.trim()) ? undefined : parseDurationText(raw)
    this.draftInvalid = next === undefined
    return this.request(before, next ?? null)
  }

  /**
   * Shows the accepted duration again instead of the typed text, unless the text is not a duration. A mistake that the
   * other input cannot repair (not a duration, or already too long) is reported now, the rest when focus leaves.
   */
  commit(): void {
    const { minutes, maxMinutes } = this
    if (this.draftInvalid || minutes !== null && maxMinutes !== undefined && minutes > maxMinutes) this.touched = true
    if (!this.draftInvalid) this.dropDrafts()
  }

  stepPart(part: 'hours' | 'minutes', direction: 1 | -1): DurationFieldChange {
    return this.stepTotal(direction * (part === 'hours' ? 60 : this.stepSize))
  }

  stepTotal(deltaMinutes: number): DurationFieldChange {
    if (this.locked || this.draftInvalid) return this.noChange()
    const before = this.minutes
    const base = before ?? 0
    // Where zero is not allowed, the smallest duration is one step, or what is there already when that is less.
    const smallest = this.options.allowZero === false ? (base > 0 ? Math.min(base, this.stepSize) : this.stepSize) : 0
    let next = Math.max(base + deltaMinutes, this.minMinutes ?? 0, smallest)
    if (this.maxMinutes !== undefined) next = Math.min(next, this.maxMinutes)
    if (!Number.isSafeInteger(next)) return this.noChange()
    this.dropDrafts()
    this.status = formatDurationText(next, this.labels.hoursUnit, this.labels.minutesUnit)
    return this.request(before, next)
  }

  clear(): DurationFieldChange {
    if (this.locked || !this.hasText()) return this.noChange()
    const before = this.minutes
    this.dropDrafts()
    this.touched = true
    this.status = this.labels.cleared
    return this.request(before, null)
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.store(this.options.defaultValue ?? this.options.defaultMinutes)
    this.touched = false
    this.status = ''
  }

  get view(): DurationFieldView {
    const { errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required, clearable } = this.options
    const labels = this.labels
    const mins = this.minutes
    const parts = splitDurationMinutes(mins ?? 0)
    const texts = this.drafts ?? this.partTexts()
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const unreadable = this.unreadableText(labels)
    const validation = this.locked ? '' : unreadable || this.problem(labels) || (required && mins === null ? labels.required : '')
    const error = errorMessage || unreadable || (this.touched || behavior === 'aria' ? validation : '')
    const fieldName = ariaLabel || label
    const part = (name: string) => fieldName ? `${fieldName}: ${name}` : name

    return {
      value: this.value,
      minutes: mins,
      minutesText: mins === null ? '' : String(mins),
      hoursText: texts.hours,
      minutesPartText: texts.minutes,
      hoursValue: parts.hours,
      minutesValue: parts.minutes,
      hoursLabel: part(labels.hours),
      minutesLabel: part(labels.minutes),
      hoursUnit: labels.hoursUnit,
      minutesUnit: labels.minutesUnit,
      increaseLabel: part(labels.increase),
      decreaseLabel: part(labels.decrease),
      clearLabel: part(labels.clear),
      canClear: !!clearable && !this.locked && this.hasText(),
      groupLabel: ariaLabelledby ? undefined : fieldName || labels.field,
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      customValidity: behavior === 'native' ? validation : '',
      behavior,
      locked: this.locked,
      status: this.status,
    }
  }

  private get minMinutes(): number | undefined { return normalizeDurationInput(this.options.min) }
  private get maxMinutes(): number | undefined { return normalizeDurationInput(this.options.max) }

  private partTexts(): { hours: string; minutes: string } {
    const { minutes: total } = this
    if (total === null) return { hours: '', minutes: '' }
    const { hours, minutes } = splitDurationMinutes(total)
    return { hours: String(hours), minutes: String(minutes).padStart(2, '0') }
  }

  private hasText(): boolean {
    const texts = this.drafts ?? this.partTexts()
    return !!(texts.hours || texts.minutes || this.reading.unreadable)
  }

  private unreadableText(labels: DurationFieldLabels): string {
    const { unreadable } = this.reading
    return unreadable !== undefined && !this.drafts ? fill(labels.unreadable, { value: unreadable }) : ''
  }

  private problem(labels: DurationFieldLabels): string {
    if (this.draftInvalid) return labels.invalid
    const mins = this.minutes
    if (mins === null) return ''
    if (this.options.allowZero === false && mins === 0) return labels.zero
    const min = this.minMinutes
    const max = this.maxMinutes
    if (min !== undefined && mins < min) return fill(labels.min, { min: formatDurationText(min, labels.hoursUnit, labels.minutesUnit) })
    if (max !== undefined && mins > max) return fill(labels.max, { max: formatDurationText(max, labels.hoursUnit, labels.minutesUnit) })
    return ''
  }

  private dropDrafts(): void {
    this.drafts = undefined
    this.draftInvalid = false
  }

  private store(source: DurationSource): void {
    this.stored = source
    this.dropDrafts()
  }

  private noChange(): DurationFieldChange {
    return { changed: false, value: this.value, minutes: this.minutes }
  }

  private request(before: number | null, next: number | null): DurationFieldChange {
    const changed = next !== before || this.reading.unreadable !== undefined
    if (this.controlled) this.requested = next
    else this.stored = next
    return { changed, value: next === null ? '' : formatIsoDuration(next), minutes: next }
  }
}

export function syncDurationField(root: HTMLElement, view: DurationFieldView): void {
  const hours = root.querySelector<HTMLInputElement>('[data-duration-part="hours"]')
  if (hours && hours.value !== view.hoursText) hours.value = view.hoursText
  const minutes = root.querySelector<HTMLInputElement>('[data-duration-part="minutes"]')
  if (minutes && minutes.value !== view.minutesPartText) minutes.value = view.minutesPartText
  const hiddenIso = root.querySelector<HTMLInputElement>('.duration-field-value')
  if (hiddenIso && hiddenIso.value !== view.value) hiddenIso.value = view.value
  const hiddenMinutes = root.querySelector<HTMLInputElement>('.duration-field-minutes-value')
  if (hiddenMinutes && hiddenMinutes.value !== view.minutesText) hiddenMinutes.value = view.minutesText
  const proxy = root.querySelector<HTMLInputElement>('.duration-field-proxy')
  if (proxy) {
    if (proxy.value !== view.value) proxy.value = view.value
    proxy.setCustomValidity(view.customValidity)
  }
}

export function connectDurationField(root: HTMLElement, state: DurationFieldState, binding: DurationFieldBinding): () => void {
  const events = new AbortController()
  const { signal } = events
  const update = (change?: DurationFieldChange) => {
    syncDurationField(root, state.view)
    if (change?.changed) {
      binding.onValueChange(change.value, change.minutes)
      binding.onMinutesChange?.(change.minutes)
    }
    binding.render()
  }
  const partOf = (target: EventTarget | null): 'hours' | 'minutes' | undefined => {
    if (!(target instanceof HTMLInputElement)) return
    const part = target.dataset.durationPart
    return part === 'hours' || part === 'minutes' ? part : undefined
  }

  root.addEventListener('input', event => {
    const part = partOf(event.target)
    if (part) update(state.inputPart(part, (event.target as HTMLInputElement).value))
  }, { signal })

  root.addEventListener('change', event => {
    if (partOf(event.target)) {
      state.commit()
      update()
    }
  }, { signal })

  root.addEventListener('keydown', event => {
    const part = partOf(event.target)
    if (!part || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      update(state.stepPart(part, event.key === 'ArrowUp' ? 1 : -1))
      return
    }
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault()
      update(state.stepTotal(event.key === 'PageUp' ? 60 : -60))
      return
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const input = event.target as HTMLInputElement
      const rtl = isRtl(root)
      const moveNext = rtl ? event.key === 'ArrowLeft' : event.key === 'ArrowRight'
      const atEdge = moveNext
        ? (input.selectionEnd ?? input.value.length) >= input.value.length
        : (input.selectionStart ?? 0) === 0
      if (!atEdge) return
      const targetPart = moveNext ? (part === 'hours' ? 'minutes' : undefined) : (part === 'minutes' ? 'hours' : undefined)
      if (targetPart) {
        event.preventDefault()
        root.querySelector<HTMLInputElement>(`[data-duration-part="${targetPart}"]`)?.focus()
      }
    }
  }, { signal })

  root.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null
    if (!target) return
    const stepBtn = target.closest<HTMLButtonElement>('[data-duration-step]')
    if (stepBtn && root.contains(stepBtn)) {
      update(state.stepPart('minutes', stepBtn.dataset.durationStep === '1' ? 1 : -1))
      return
    }
    const clearBtn = target.closest<HTMLButtonElement>('[data-duration-clear]')
    if (clearBtn && root.contains(clearBtn)) {
      update(state.clear())
      root.querySelector<HTMLInputElement>('[data-duration-part="hours"]')?.focus()
    }
  }, { signal })

  redirectProxyFocus(root, '.duration-field-proxy', signal, () => root.querySelector<HTMLInputElement>('[data-duration-part="hours"]'))

  connectFieldLifecycle(root, signal, {
    leave: () => {
      state.commit()
      state.showValidation()
      update()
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

  return () => events.abort()
}
