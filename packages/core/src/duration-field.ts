import { mergeAriaIds } from './a11y.js'
import { isRtl } from './direction.js'
import { formatDurationText, formatIsoDuration, normalizeDurationInput, parseDurationText, parseIsoDuration, splitDurationMinutes } from './duration.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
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
  required: string
  invalid: string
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

const defaultLabels: DurationFieldLabels = {
  field: 'Duration',
  hours: 'Hours',
  minutes: 'Minutes',
  hoursUnit: 'h',
  minutesUnit: 'm',
  increase: 'Increase duration',
  decrease: 'Decrease duration',
  clear: 'Clear duration',
  required: 'Enter a duration.',
  invalid: 'Enter a valid duration.',
  zero: 'Duration must be greater than zero.',
  min: 'Duration must be at least {min}.',
  max: 'Duration must be at most {max}.',
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (token, name: string) => values[name] ?? token)
}

/** Hours-and-minutes duration state shared by every adapter, synced as ISO 8601 and total minutes. */
export class DurationFieldState {
  noValidate = false
  private readonly id: string
  private options: DurationFieldOptions
  private internalMinutes: number | null
  private lastOwnerKey: string
  private hoursDraft: string | undefined
  private minutesDraft: string | undefined
  private invalidDraft = false
  private touched = false
  private status = ''

  constructor(id: string, options: DurationFieldOptions = {}) {
    this.id = id
    this.options = options
    this.internalMinutes = this.initialMinutes(options)
    this.lastOwnerKey = this.ownerKey(options)
    this.sync(options)
  }

  private get controlled() { return this.options.value !== undefined || this.options.minutes !== undefined }
  private get locked() { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): DurationFieldLabels { return { ...defaultLabels, ...this.options.labels } }
  private get stepSize(): number {
    const step = this.options.step
    return step && Number.isInteger(step) && step > 0 ? step : 1
  }

  private initialMinutes(options: DurationFieldOptions): number | null {
    if (options.defaultValue !== undefined) return parseIsoDuration(options.defaultValue) ?? null
    if (options.defaultMinutes !== undefined && options.defaultMinutes !== null) {
      return normalizeDurationInput(options.defaultMinutes) ?? null
    }
    return null
  }

  private ownerMinutes(options: DurationFieldOptions): { present: boolean; valid: boolean; minutes: number | null } {
    if (options.value !== undefined) {
      if (options.value === '') return { present: true, valid: true, minutes: null }
      const parsed = parseIsoDuration(options.value)
      return { present: true, valid: parsed !== undefined, minutes: parsed ?? null }
    }
    if (options.minutes !== undefined) {
      if (options.minutes === null) return { present: true, valid: true, minutes: null }
      const parsed = normalizeDurationInput(options.minutes)
      return { present: true, valid: parsed !== undefined, minutes: parsed ?? null }
    }
    return { present: false, valid: true, minutes: this.internalMinutes }
  }

  private ownerKey(options: DurationFieldOptions): string {
    if (options.value !== undefined) return `v:${options.value}`
    if (options.minutes !== undefined) return `m:${String(options.minutes)}`
    return 'u'
  }

  private get acceptedMinutes(): number | null {
    if (this.invalidDraft) return null
    const owner = this.ownerMinutes(this.options)
    return owner.present ? owner.minutes : this.internalMinutes
  }

  get minutes(): number | null { return this.acceptedMinutes }
  get value(): string {
    const mins = this.acceptedMinutes
    return mins === null ? '' : formatIsoDuration(mins)
  }

  sync(options: DurationFieldOptions): void {
    this.options = options
    const key = this.ownerKey(options)
    if (key !== this.lastOwnerKey) {
      this.lastOwnerKey = key
      this.hoursDraft = undefined
      this.minutesDraft = undefined
      this.invalidDraft = false
    }
  }

  setValue(value: string): void {
    this.internalMinutes = value ? (parseIsoDuration(value) ?? null) : null
    this.hoursDraft = undefined
    this.minutesDraft = undefined
    this.invalidDraft = !!value && this.internalMinutes === null
  }

  setMinutes(minutes: number | null): void {
    this.internalMinutes = minutes === null ? null : (normalizeDurationInput(minutes) ?? null)
    this.hoursDraft = undefined
    this.minutesDraft = undefined
    this.invalidDraft = minutes !== null && this.internalMinutes === null
  }

  inputPart(part: 'hours' | 'minutes', raw: string): DurationFieldChange {
    if (this.locked) return this.noChange()
    // Allow pasting full durations ("PT1H30M", "1:30", "1h 30m") directly into either input.
    if (/[a-zA-Z:а-яА-ЯіІїЇєЄ]/.test(raw)) {
      const parsed = parseDurationText(raw)
      if (parsed !== undefined) {
        this.hoursDraft = undefined
        this.minutesDraft = undefined
        this.invalidDraft = false
        return this.commitMinutes(parsed)
      }
    }

    if (part === 'hours') this.hoursDraft = raw
    else this.minutesDraft = raw

    const hText = (this.hoursDraft ?? this.displayedHours()).trim()
    const mText = (this.minutesDraft ?? this.displayedMinutes()).trim()
    if (!hText && !mText) {
      this.invalidDraft = false
      return this.commitMinutes(null)
    }
    if ((hText && !/^\d+$/.test(hText)) || (mText && !/^\d+$/.test(mText))) {
      this.invalidDraft = true
      return this.emitIfChanged(null)
    }
    const hours = hText ? Number(hText) : 0
    const mins = mText ? Number(mText) : 0
    if (!Number.isSafeInteger(hours) || !Number.isSafeInteger(mins)) {
      this.invalidDraft = true
      return this.emitIfChanged(null)
    }
    this.invalidDraft = false
    return this.commitMinutes(hours * 60 + mins)
  }

  commit(): void {
    if (this.invalidDraft) return
    this.hoursDraft = undefined
    this.minutesDraft = undefined
  }

  stepPart(part: 'hours' | 'minutes', direction: 1 | -1): DurationFieldChange {
    if (this.locked || this.invalidDraft) return this.noChange()
    const delta = part === 'hours' ? direction * 60 : direction * this.stepSize
    return this.stepTotal(delta)
  }

  stepTotal(deltaMinutes: number): DurationFieldChange {
    if (this.locked || this.invalidDraft) return this.noChange()
    const base = this.acceptedMinutes ?? this.minMinutes ?? 0
    let next = base + deltaMinutes
    const min = this.minMinutes ?? 0
    const max = this.maxMinutes
    if (next < min) next = min
    if (max !== undefined && next > max) next = max
    if (next < 0) next = 0
    this.hoursDraft = undefined
    this.minutesDraft = undefined
    const change = this.commitMinutes(next)
    this.status = formatDurationText(next, this.labels.hoursUnit, this.labels.minutesUnit)
    return change
  }

  clear(): DurationFieldChange {
    if (this.locked || (this.acceptedMinutes === null && this.hoursDraft === undefined && this.minutesDraft === undefined)) {
      return this.noChange()
    }
    this.hoursDraft = undefined
    this.minutesDraft = undefined
    this.invalidDraft = false
    this.touched = true
    this.status = this.labels.clear
    return this.commitMinutes(null)
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.internalMinutes = this.initialMinutes(this.options)
    this.hoursDraft = undefined
    this.minutesDraft = undefined
    this.invalidDraft = false
    this.touched = false
    this.status = ''
  }

  get view(): DurationFieldView {
    const { errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required, clearable } = this.options
    const labels = this.labels
    const mins = this.acceptedMinutes
    const parts = mins !== null ? splitDurationMinutes(mins) : { hours: 0, minutes: 0 }
    const hoursText = this.hoursDraft !== undefined ? this.hoursDraft : (mins !== null ? String(parts.hours) : '')
    const minutesPartText = this.minutesDraft !== undefined ? this.minutesDraft : (mins !== null ? String(parts.minutes).padStart(2, '0') : '')
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const problem = this.locked ? '' : this.problem(labels)
    const validation = problem || (required && !this.locked && mins === null ? labels.required : '')
    const error = errorMessage || (this.touched || behavior === 'aria' ? validation : '')
    const fieldName = ariaLabel || label
    const part = (name: string) => fieldName ? `${fieldName}: ${name}` : name

    return {
      value: mins === null ? '' : formatIsoDuration(mins),
      minutes: mins,
      minutesText: mins === null ? '' : String(mins),
      hoursText,
      minutesPartText,
      hoursValue: parts.hours,
      minutesValue: parts.minutes,
      hoursLabel: part(labels.hours),
      minutesLabel: part(labels.minutes),
      hoursUnit: labels.hoursUnit,
      minutesUnit: labels.minutesUnit,
      increaseLabel: part(labels.increase),
      decreaseLabel: part(labels.decrease),
      clearLabel: part(labels.clear),
      canClear: !!clearable && !this.locked && (mins !== null || !!hoursText || !!minutesPartText),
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

  private displayedHours(): string {
    const mins = this.acceptedMinutes
    return mins === null ? '' : String(splitDurationMinutes(mins).hours)
  }

  private displayedMinutes(): string {
    const mins = this.acceptedMinutes
    return mins === null ? '' : String(splitDurationMinutes(mins).minutes).padStart(2, '0')
  }

  private problem(labels: DurationFieldLabels): string {
    const owner = this.ownerMinutes(this.options)
    if (this.invalidDraft || !owner.valid) return labels.invalid
    const mins = this.acceptedMinutes
    if (mins === null) return ''
    if (this.options.allowZero === false && mins === 0) return labels.zero
    const min = this.minMinutes
    const max = this.maxMinutes
    if (min !== undefined && mins < min) return fill(labels.min, { min: formatDurationText(min, labels.hoursUnit, labels.minutesUnit) })
    if (max !== undefined && mins > max) return fill(labels.max, { max: formatDurationText(max, labels.hoursUnit, labels.minutesUnit) })
    return ''
  }

  private noChange(): DurationFieldChange {
    return { changed: false, value: this.value, minutes: this.minutes }
  }

  private commitMinutes(next: number | null): DurationFieldChange {
    const prev = this.acceptedMinutes
    if (!this.controlled) this.internalMinutes = next
    const value = next === null ? '' : formatIsoDuration(next)
    return { changed: next !== prev, value, minutes: next }
  }

  private emitIfChanged(next: number | null): DurationFieldChange {
    const value = next === null ? '' : formatIsoDuration(next)
    return { changed: true, value, minutes: next }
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
      state.showValidation()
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

  connectFieldLifecycle(root, signal, {
    leave: () => {
      state.commit()
      state.showValidation()
      update()
    },
    invalid: () => {
      state.showValidation()
      update()
      root.querySelector<HTMLInputElement>('[data-duration-part="hours"]')?.focus()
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
