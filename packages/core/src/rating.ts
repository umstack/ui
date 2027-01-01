import { mergeAriaIds } from './a11y.js'
import { focusAfterRender } from './field-edit.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import type { ValidationBehavior } from './types.js'

export type RatingVariant = 'star' | 'number'

export interface RatingLabels {
  group: string
  /** `{value}` and `{max}` are filled for each option's accessible label. */
  item: string
  itemSingular: string
  clear: string
  required: string
  selected: string
  cleared: string
}

export interface RatingOptions {
  value?: number | null
  defaultValue?: number | null
  max?: number
  variant?: RatingVariant
  allowClear?: boolean
  name?: string
  labels?: Partial<RatingLabels>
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

export interface RatingItemView {
  id: string
  value: number
  label: string
  checked: boolean
  filled: boolean
}

export interface RatingView {
  items: RatingItemView[]
  value: number | null
  max: number
  variant: RatingVariant
  inputName: string
  canClear: boolean
  clearLabel: string
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  behavior: ValidationBehavior
  /** For the native attribute. False for a read-only rating, and when the application validates the field itself. */
  required: boolean
  locked: boolean
  status: string
}

const ratingLabels = /* @__PURE__ */ labelTable<RatingLabels>(({ t }) => ({
  group: t('rating.group', 'Rating'),
  item: t('rating.item', '{value} out of {max}'),
  itemSingular: t('rating.itemSingular', '1 out of {max}'),
  clear: t('rating.clear', 'Clear rating'),
  required: t('rating.required', 'Choose a rating.'),
  selected: t('rating.selected', 'Rated {value} out of {max}.'),
  cleared: t('rating.cleared', 'Rating cleared.'),
}))

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder)
}

/** Star and number rating built on native radio buttons. */
export class RatingState {
  noValidate = false
  private options: RatingOptions
  private readonly id: string
  private internalValue: number | null
  private status = ''
  private touched = false

  constructor(id: string, options: RatingOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = this.clamp(options.defaultValue)
  }

  private get max(): number {
    const raw = this.options.max ?? 5
    return Number.isInteger(raw) && raw >= 2 ? raw : 5
  }
  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): RatingLabels { return ratingLabels(this.options.labels, this.options.i18n) }

  get value(): number | null {
    const raw = this.options.value !== undefined ? this.options.value : this.internalValue
    return this.clamp(raw)
  }

  sync(options: RatingOptions): void {
    this.options = options
  }

  setValue(value: number | null): void {
    this.internalValue = this.clamp(value)
  }

  select(rating: number): { changed: boolean; value: number | null } {
    const next = this.clamp(rating)
    if (this.locked || next === null || next === this.value) {
      return { changed: false, value: this.value }
    }
    if (this.options.value === undefined) this.internalValue = next
    this.status = fill(this.labels.selected, { value: String(next), max: String(this.max) })
    return { changed: true, value: next }
  }

  clear(): { changed: boolean; value: number | null } {
    if (this.locked || !this.options.allowClear || this.value === null) {
      return { changed: false, value: this.value }
    }
    if (this.options.value === undefined) this.internalValue = null
    this.status = this.labels.cleared
    return { changed: true, value: null }
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    this.internalValue = this.clamp(this.options.defaultValue)
    this.status = ''
    this.touched = false
  }

  get view(): RatingView {
    const {
      variant = 'star', allowClear = false, name, label, ariaLabel, ariaLabelledby,
      ariaDescribedby, description, errorMessage, required,
    } = this.options
    const labels = this.labels
    const max = this.max
    const value = this.value
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const missing = required && !this.locked && value === null ? labels.required : ''
    const error = errorMessage || (this.touched || behavior === 'aria' ? missing : '')

    const items: RatingItemView[] = []
    for (let n = 1; n <= max; n++) {
      const template = n === 1 ? labels.itemSingular : labels.item
      items.push({
        id: `${this.id}-item-${n}`,
        value: n,
        label: fill(template, { value: String(n), max: String(max) }),
        checked: value === n,
        filled: value !== null && n <= value,
      })
    }

    return {
      items,
      value,
      max,
      variant,
      inputName: name || `${this.id}-rating`,
      canClear: allowClear && !this.locked && value !== null,
      clearLabel: labels.clear,
      groupLabel: ariaLabel || (!label && !ariaLabelledby ? labels.group : undefined),
      groupLabelledby: ariaLabelledby || (label && !ariaLabel ? `${this.id}-label` : undefined),
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      behavior,
      required: !!required && !this.locked && behavior === 'native',
      locked: this.locked,
      status: this.status,
    }
  }

  private clamp(val: number | null | undefined): number | null {
    if (val === null || val === undefined || !Number.isFinite(val)) return null
    const rounded = Math.round(val)
    if (rounded < 1 || rounded > this.max) return null
    return rounded
  }
}

let pendingClicks: WeakSet<HTMLElement> | undefined

export function syncRating(root: HTMLElement, view: RatingView): void {
  if (pendingClicks?.has(root)) return
  const inputs = root.querySelectorAll<HTMLInputElement>('.rating-input')
  for (const input of inputs) {
    const shouldCheck = view.value !== null && Number(input.value) === view.value
    if (input.checked !== shouldCheck) input.checked = shouldCheck
  }
}

export interface RatingBinding {
  onValueChange(value: number | null): void
  render(): void
}

export function connectRating(
  root: HTMLElement,
  state: RatingState,
  binding: RatingBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events

  const finish = (change?: { changed: boolean; value: number | null }) => {
    syncRating(root, state.view)
    if (change?.changed) binding.onValueChange(change.value)
    binding.render()
  }

  root.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null
    if (!target) return
    if (target instanceof HTMLInputElement && target.classList.contains('rating-input')) {
      if (state.view.locked) {
        event.preventDefault()
        return
      }
      ;(pendingClicks ??= new WeakSet()).add(root)
      queueMicrotask(() => pendingClicks?.delete(root))
      return
    }
    const clearBtn = target.closest<HTMLButtonElement>('.rating-clear')
    if (clearBtn && root.contains(clearBtn) && !clearBtn.disabled) {
      finish(state.clear())
      // The button disappears with the rating. The first item is where Tab enters the group.
      focusAfterRender(signal, () => state.value === null ? root.querySelector<HTMLInputElement>('.rating-input') : undefined)
    }
  }, { signal })

  root.addEventListener('change', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('rating-input') || !target.checked) return
    pendingClicks?.delete(root)
    finish(state.select(Number(target.value)))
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

  syncRating(root, state.view)
  return () => events.abort()
}
