import { mergeAriaIds } from './a11y.js'
import { formatColor, parseColor } from './color.js'
import type { ValidationBehavior } from './types.js'

export interface ColorSwatch {
  value: string
  /** Spoken and announced instead of the bare value, for example "Brand blue". */
  label?: string
}

/** Every string the component adds. Replace them to translate the control. */
export interface ColorPickerLabels {
  /** Name of the field when the application supplies none. */
  field: string
  picker: string
  opacity: string
  swatches: string
  empty: string
  invalid: string
  opaque: string
  required: string
}

export interface ColorPickerOptions {
  value?: string
  defaultValue?: string
  /** Adds the opacity slider and accepts colors with transparency. */
  alpha?: boolean
  swatches?: readonly (string | ColorSwatch)[]
  labels?: Partial<ColorPickerLabels>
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

export interface ColorPickerSwatchView {
  value: string
  label: string
  selected: boolean
}

/** Everything an adapter renders. DOM properties are applied by `syncColorPicker`. */
export interface ColorPickerView {
  /** Text field content: the user's own text while editing, otherwise the canonical value. */
  text: string
  /** Submitted value: canonical hex, or empty when there is no valid color. */
  value: string
  /** `#rrggbb` for the native color input, which cannot be empty or transparent. */
  nativeValue: string
  /** CSS color to paint, or `undefined` when no color is chosen. */
  paint: string | undefined
  opacity: number
  opacityText: string
  swatches: ColorPickerSwatchView[]
  labels: ColorPickerLabels
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  inputLabel: string | undefined
  nativeLabel: string
  describedBy: string | undefined
  error: string
  /** Message for `setCustomValidity`. Empty when the field is valid or validation is ARIA-only. */
  customValidity: string
  behavior: ValidationBehavior
  /** Native choices have no read-only state, so they are disabled for read-only fields too. */
  locked: boolean
  opacityLocked: boolean
  /** Polite announcement of the last completed change. */
  status: string
}

const defaultLabels: ColorPickerLabels = {
  field: 'Color',
  picker: 'Choose color',
  opacity: 'Opacity',
  swatches: 'Swatches',
  empty: 'No color',
  invalid: 'Enter a color such as #006fee.',
  opaque: 'Enter a color without transparency.',
  required: 'Choose a color.',
}

/** Shown by the native picker when the field is empty. Choosing the seed itself fires no event, so it is not black. */
const emptyNativeValue = '#808080'

/** Color value, typed draft, and validation shared by every adapter. */
export class ColorPickerState {
  /** True while the owning form has `novalidate`. */
  noValidate = false
  private options: ColorPickerOptions
  private readonly id: string
  private internalValue: string
  private lastRawValue: string
  private draft: string | undefined
  private requested: string | undefined
  private announcing: string | undefined
  private touched = false
  private status = ''

  constructor(id: string, options: ColorPickerOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = options.defaultValue ?? ''
    this.lastRawValue = this.rawValue
  }

  private get rawValue() { return this.options.value ?? this.internalValue }
  private get locked() { return !!(this.options.disabled || this.options.readOnly) }
  /** Canonical accepted value, or `undefined` when the owner supplied something unreadable. */
  private get accepted() { return this.normalize(this.rawValue) }
  private get labels(): ColorPickerLabels { return { ...defaultLabels, ...this.options.labels } }
  private get text() { return this.draft ?? this.accepted ?? this.rawValue }

  get value(): string {
    return this.normalize(this.text) === undefined ? '' : this.accepted ?? ''
  }

  sync(options: ColorPickerOptions): void {
    this.options = options
    if (this.rawValue !== this.lastRawValue) {
      this.lastRawValue = this.rawValue
      const accepted = this.accepted
      // An owner accepting the typed color must not rewrite the text under the caret.
      const answersEdit = accepted !== undefined && accepted === this.requested
      if (this.draft !== undefined && !answersEdit && this.normalize(this.draft) !== accepted) this.draft = undefined
      if (answersEdit) this.requested = undefined
    }
    this.settleStatus()
  }

  /** Replaces the uncontrolled value from code. */
  setValue(value: string): void {
    this.internalValue = value
    this.lastRawValue = this.rawValue
    this.draft = undefined
    this.requested = undefined
  }

  /** Records typed text. Returns the new value when the text is a different color or empty. */
  input(text: string): string | undefined {
    if (this.locked) return
    this.draft = text
    this.announcing = undefined
    const next = this.normalize(text)
    return next === undefined ? undefined : this.request(next)
  }

  /** Takes a color from the native picker, which has no opacity, and keeps the current opacity. */
  pick(color: string): string | undefined {
    const next = parseColor(color)
    if (!next || this.locked) return
    return this.choose(formatColor({ ...next, alpha: this.current?.alpha ?? 1 }))
  }

  select(swatch: string): string | undefined {
    const next = this.normalize(swatch)
    if (!next || this.locked) return
    return this.choose(next)
  }

  setOpacity(percent: number): string | undefined {
    const current = this.current
    if (!current || !this.options.alpha || this.locked || !Number.isFinite(percent)) return
    return this.choose(formatColor({ ...current, alpha: Math.min(100, Math.max(0, percent)) / 100 }))
  }

  /** Finishes a text edit: a readable draft becomes the canonical value and an unreadable one stays as typed. */
  commit(): void {
    if (this.draft !== undefined && this.normalize(this.draft) !== undefined) this.draft = undefined
  }

  /** Announces the finished change, once a controlled owner has accepted it. */
  announce(): void {
    if (this.normalize(this.text) === undefined) return
    this.announcing = this.requested ?? this.accepted
    this.settleStatus()
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.internalValue = this.options.defaultValue ?? ''
    this.lastRawValue = this.rawValue
    this.draft = this.requested = this.announcing = undefined
    this.touched = false
    this.status = ''
  }

  get view(): ColorPickerView {
    const { alpha, errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required } = this.options
    const labels = this.labels
    const accepted = this.accepted
    const current = this.current
    const opacity = Math.round((current?.alpha ?? 1) * 100)
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const draftError = this.draftError(labels)
    const validation = draftError || (required && !this.locked && !this.text.trim() ? labels.required : '')
    const error = errorMessage || (this.touched || behavior === 'aria' ? validation : '')
    const fieldName = ariaLabel || label
    return {
      text: this.text,
      value: this.value,
      nativeValue: accepted ? accepted.slice(0, 7) : emptyNativeValue,
      paint: accepted || undefined,
      opacity,
      opacityText: `${opacity}%`,
      swatches: this.swatches(accepted, labels),
      labels,
      groupLabel: ariaLabelledby || (label && !ariaLabel) ? undefined : fieldName || labels.field,
      groupLabelledby: ariaLabelledby || (label && !ariaLabel ? `${this.id}-label` : undefined),
      inputLabel: ariaLabelledby || (label && !ariaLabel) ? undefined : fieldName || labels.field,
      nativeLabel: `${fieldName ? `${fieldName}: ` : ''}${labels.picker}, ${this.describe(accepted, labels)}`,
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      customValidity: behavior === 'native' ? draftError : '',
      behavior,
      locked: this.locked,
      opacityLocked: this.locked || !alpha || !current,
      status: this.status,
    }
  }

  private get current() { return parseColor(this.accepted) }

  /** Canonical color, an empty string for blank text, or `undefined` when this field cannot hold it. */
  private normalize(text: string): string | undefined {
    if (!text.trim()) return ''
    const color = parseColor(text)
    if (!color) return
    const value = formatColor(color)
    return value.length > 7 && !this.options.alpha ? undefined : value
  }

  private choose(next: string) {
    this.draft = undefined
    this.announcing = undefined
    return this.request(next)
  }

  private request(next: string): string | undefined {
    if (next === this.accepted) {
      this.requested = undefined
      return
    }
    if (this.options.value === undefined) {
      this.internalValue = next
      this.lastRawValue = next
    } else this.requested = next
    return next
  }

  private draftError(labels: ColorPickerLabels): string {
    if (this.locked || this.normalize(this.text) !== undefined) return ''
    return parseColor(this.text) ? labels.opaque : labels.invalid
  }

  private swatches(accepted: string | undefined, labels: ColorPickerLabels): ColorPickerSwatchView[] {
    const result = new Map<string, ColorPickerSwatchView>()
    for (const item of this.options.swatches ?? []) {
      const swatch = typeof item === 'string' ? { value: item } : item
      const value = this.normalize(swatch.value)
      if (value && !result.has(value)) {
        result.set(value, { value, label: swatch.label || this.spokenValue(value, labels), selected: value === accepted })
      }
    }
    return [...result.values()]
  }

  private spokenValue(value: string, labels: ColorPickerLabels): string {
    if (value.length <= 7) return value
    return `${value.slice(0, 7)}, ${labels.opacity} ${Math.round(parseColor(value)!.alpha * 100)}%`
  }

  private describe(value: string | undefined, labels: ColorPickerLabels): string {
    if (!value) return labels.empty
    const spoken = this.spokenValue(value, labels)
    const name = this.options.swatches?.find((item): item is ColorSwatch =>
      typeof item !== 'string' && !!item.label && this.normalize(item.value) === value)?.label
    return name ? `${name}, ${spoken}` : spoken
  }

  private settleStatus() {
    if (this.announcing === undefined || this.announcing !== this.accepted) return
    this.status = this.describe(this.announcing, this.labels)
    this.announcing = undefined
  }
}

/** Applies live control values and validity after a render. Attributes alone do not update an edited input. */
export function syncColorPicker(root: HTMLElement, view: ColorPickerView): void {
  const set = (name: string, value: string) => {
    const input = root.querySelector<HTMLInputElement>(`.color-picker-${name}`)
    if (input && input.value !== value) input.value = value
    return input
  }
  set('native', view.nativeValue)
  set('range', String(view.opacity))
  set('value', view.value)
  set('input', view.text)?.setCustomValidity(view.customValidity)
}

export interface ColorPickerBinding {
  /** Reports a requested value. Native form values are already up to date. */
  onValueChange(value: string): void
  /** Renders `state.view` again. */
  render(): void
}

/** Connects the native controls rendered inside `root` to the shared state. Returns the cleanup. */
export function connectColorPicker(root: HTMLElement, state: ColorPickerState, binding: ColorPickerBinding): () => void {
  const events = new AbortController()
  const { signal } = events
  const resets = new Set<ReturnType<typeof setTimeout>>()
  const update = (value?: string) => {
    syncColorPicker(root, state.view)
    if (value !== undefined) binding.onValueChange(value)
    binding.render()
  }
  const control = (event: Event) => {
    const target = event.target
    if (!(target instanceof HTMLInputElement)) return
    const name = ['input', 'native', 'range'].find(part => target.classList.contains(`color-picker-${part}`))
    return name ? { name, value: target.value } : undefined
  }

  root.addEventListener('input', event => {
    const edited = control(event)
    if (edited?.name === 'input') update(state.input(edited.value))
    else if (edited?.name === 'native') update(state.pick(edited.value))
    else if (edited?.name === 'range') update(state.setOpacity(Number(edited.value)))
  }, { signal })
  root.addEventListener('change', event => {
    const edited = control(event)
    if (!edited || edited.name === 'range') return
    if (edited.name === 'input') {
      state.commit()
      state.showValidation()
    }
    state.announce()
    update()
  }, { signal })
  root.addEventListener('click', event => {
    const swatch = event.target instanceof Element ? event.target.closest<HTMLElement>('.color-picker-swatch') : null
    if (!swatch?.dataset.colorValue || !root.contains(swatch)) return
    const value = state.select(swatch.dataset.colorValue)
    state.announce()
    update(value)
  }, { signal })
  root.addEventListener('focusout', event => {
    if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return
    queueMicrotask(() => {
      // Opening the native picker or switching windows keeps the same active element.
      if (signal.aborted || root.contains(document.activeElement)) return
      state.commit()
      state.showValidation()
      update()
    })
  }, { signal })
  // `invalid` does not bubble. The browser still focuses the field and shows its own message.
  root.addEventListener('invalid', () => {
    state.showValidation()
    update()
  }, { capture: true, signal })

  const form = root.closest('form')
  if (form) {
    form.addEventListener('reset', event => {
      // Wait for later listeners, which may cancel, and for the browser's own reset.
      const task = setTimeout(() => {
        resets.delete(task)
        if (event.defaultPrevented) return
        state.reset()
        update()
      }, 0)
      resets.add(task)
    }, { signal })
    const readNoValidate = () => {
      if (state.noValidate === form.noValidate) return
      state.noValidate = form.noValidate
      update()
    }
    const observer = new MutationObserver(readNoValidate)
    observer.observe(form, { attributes: true, attributeFilter: ['novalidate'] })
    signal.addEventListener('abort', () => observer.disconnect(), { once: true })
    readNoValidate()
  }

  return () => {
    events.abort()
    for (const task of resets) clearTimeout(task)
    resets.clear()
  }
}
