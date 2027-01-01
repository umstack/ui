import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import type { ValidationBehavior } from './types.js'

export type ChoiceCardsMode = 'single' | 'multiple'

export interface ChoiceCardOption {
  value: string
  title: string
  description?: string
  imageSrc?: string
  imageAlt?: string
  badge?: string
  disabled?: boolean
}

export interface ChoiceCardsLabels {
  group: string
  required: string
  selected: string
  deselected: string
}

export interface ChoiceCardsOptions {
  options: readonly ChoiceCardOption[]
  selectionMode?: ChoiceCardsMode
  value?: readonly string[]
  defaultValue?: readonly string[]
  name?: string
  labels?: Partial<ChoiceCardsLabels>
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

export interface ChoiceCardItemView {
  id: string
  value: string
  title: string
  description: string | undefined
  imageSrc: string | undefined
  imageAlt: string
  badge: string | undefined
  checked: boolean
  disabled: boolean
  inputType: 'radio' | 'checkbox'
  inputName: string
}

export interface ChoiceCardsView {
  items: ChoiceCardItemView[]
  values: string[]
  mode: ChoiceCardsMode
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  customValidity: string
  behavior: ValidationBehavior
  /**
   * For the native attribute of every card. False for read-only cards, because nobody could meet the requirement,
   * for checkboxes, because HTML would then ask for all of them (`customValidity` asks for at least one),
   * and when the application validates the field itself.
   */
  required: boolean
  locked: boolean
  status: string
}

const choiceCardsLabels = /* @__PURE__ */ labelTable<ChoiceCardsLabels>(({ t }) => ({
  group: t('choiceCards.group', 'Choices'),
  required: t('choiceCards.required', 'Select at least one option.'),
  selected: t('choiceCards.selected', 'Selected {title}.'),
  deselected: t('choiceCards.deselected', 'Deselected {title}.'),
}))

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder)
}

/** Radio and checkbox choice cards with pictures and text, built on native inputs. */
export class ChoiceCardsState {
  noValidate = false
  private options: ChoiceCardsOptions
  private readonly id: string
  /** Kept as given: the options they belong to may arrive later. */
  private internalValues: readonly string[]
  private status = ''
  private touched = false

  constructor(id: string, options: ChoiceCardsOptions) {
    this.id = id
    this.options = options
    this.internalValues = options.defaultValue ?? []
  }

  private get mode(): ChoiceCardsMode { return this.options.selectionMode ?? 'single' }
  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): ChoiceCardsLabels { return choiceCardsLabels(this.options.labels, this.options.i18n) }

  get values(): string[] {
    const raw = this.options.value !== undefined ? this.options.value : this.internalValues
    return this.normalize(raw)
  }

  sync(options: ChoiceCardsOptions): void {
    this.options = options
  }

  setValues(values: readonly string[]): void {
    this.internalValues = values
  }

  toggle(value: string, checked: boolean): { changed: boolean; value: string[] } {
    const option = this.options.options.find(item => item.value === value)
    if (this.locked || !option || option.disabled) {
      return { changed: false, value: this.values }
    }
    const current = this.values
    let next: string[]
    if (this.mode === 'single') {
      if (!checked || (current.length === 1 && current[0] === value)) {
        return { changed: false, value: current }
      }
      next = [value]
      this.status = fill(this.labels.selected, { title: option.title })
    } else {
      const set = new Set(current)
      if (checked) {
        if (set.has(value)) return { changed: false, value: current }
        set.add(value)
        this.status = fill(this.labels.selected, { title: option.title })
      } else {
        if (!set.has(value)) return { changed: false, value: current }
        set.delete(value)
        this.status = fill(this.labels.deselected, { title: option.title })
      }
      next = this.options.options.map(o => o.value).filter(v => set.has(v))
    }

    if (this.options.value === undefined) this.internalValues = next
    return { changed: true, value: next }
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    this.internalValues = this.options.defaultValue ?? []
    this.status = ''
    this.touched = false
  }

  get view(): ChoiceCardsView {
    const {
      options, name, label, ariaLabel, ariaLabelledby, ariaDescribedby,
      description, errorMessage, required, disabled,
    } = this.options
    const labels = this.labels
    const mode = this.mode
    const values = this.values
    const selectedSet = new Set(values)
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const inputName = name || `${this.id}-group`
    const inputType = mode === 'single' ? 'radio' : 'checkbox'

    const missing = required && !this.locked && values.length === 0 ? labels.required : ''
    const error = errorMessage || (this.touched || behavior === 'aria' ? missing : '')
    const customValidity = behavior === 'native' ? missing : ''

    return {
      items: options.map((opt, index) => ({
        id: `${this.id}-opt-${index}`,
        value: opt.value,
        title: opt.title,
        description: opt.description,
        imageSrc: opt.imageSrc,
        imageAlt: opt.imageAlt ?? '',
        badge: opt.badge,
        checked: selectedSet.has(opt.value),
        disabled: !!disabled || !!opt.disabled,
        inputType,
        inputName,
      })),
      values,
      mode,
      groupLabel: ariaLabel || (!label && !ariaLabelledby ? labels.group : undefined),
      groupLabelledby: ariaLabelledby || (label && !ariaLabel ? `${this.id}-label` : undefined),
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      customValidity,
      behavior,
      required: !!required && !this.locked && mode === 'single' && behavior === 'native',
      locked: this.locked,
      status: this.status,
    }
  }

  private normalize(raw: readonly string[] | undefined): string[] {
    if (!raw?.length) return []
    const valid = new Set(this.options.options.map(o => o.value))
    const filtered = raw.filter(v => valid.has(v))
    if (this.mode === 'single') return filtered.length ? [filtered[0]!] : []
    return [...new Set(filtered)]
  }
}

let pendingClicks: WeakSet<HTMLElement> | undefined

export function syncChoiceCards(root: HTMLElement, view: ChoiceCardsView): void {
  const inputs = [...root.querySelectorAll<HTMLInputElement>('.choice-card-input')]
  let validityTargetAssigned = false
  const deferChecked = pendingClicks?.has(root) ?? false
  for (const input of inputs) {
    const item = view.items.find(i => i.value === input.value)
    if (!item) continue
    if (!deferChecked && input.checked !== item.checked) input.checked = item.checked
    if (!item.disabled && !validityTargetAssigned) {
      input.setCustomValidity(view.customValidity)
      validityTargetAssigned = true
    } else {
      input.setCustomValidity('')
    }
  }
}

export interface ChoiceCardsBinding {
  onValueChange(value: string[]): void
  render(): void
}

export function connectChoiceCards(
  root: HTMLElement,
  state: ChoiceCardsState,
  binding: ChoiceCardsBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events

  const finish = (change?: { changed: boolean; value: string[] }) => {
    syncChoiceCards(root, state.view)
    if (change?.changed) binding.onValueChange(change.value)
    binding.render()
  }

  root.addEventListener('click', event => {
    const input = event.target instanceof HTMLInputElement && event.target.classList.contains('choice-card-input')
      ? event.target
      : null
    if (!input) return
    if (state.view.locked) {
      event.preventDefault()
      return
    }
    ;(pendingClicks ??= new WeakSet()).add(root)
    queueMicrotask(() => pendingClicks?.delete(root))
  }, { signal })

  root.addEventListener('change', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('choice-card-input')) return
    pendingClicks?.delete(root)
    const result = state.toggle(target.value, target.checked)
    finish(result)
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

  syncChoiceCards(root, state.view)
  return () => events.abort()
}
