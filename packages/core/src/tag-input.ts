import { mergeAriaIds } from './a11y.js'
import { inlineArrowStep } from './direction.js'
import { focusAfterRender } from './field-edit.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { normalizeApostrophes } from './search-text.js'
import type { ValidationBehavior } from './types.js'

export type TagInputType = 'text' | 'email' | 'url'

/** Every string the component adds. Replace them to translate the control. */
export interface TagInputLabels {
  /** Name of the field when the application supplies none. */
  field: string
  /** Accessible name for the list of added tags. */
  list: string
  /** `{value}` is the tag text. */
  remove: string
  required: string
  /** `{value}` is the rejected entry. */
  invalid: string
  invalidEmail: string
  invalidUrl: string
  /** `{value}` is the duplicate entry. */
  duplicate: string
  /** `{max}` is the maximum number of tags. */
  maxTags: string
  /** `{value}` is the added tag. */
  added: string
  /** `{count}` is the number of added tags. */
  addedMany: string
  /** `{value}` is the removed tag. */
  removed: string
  /** `{added}` and `{skipped}` describe a multi-value paste result. */
  pasteSummary: string
  /** `{count}` entries and their `{values}`. */
  skippedDuplicates: string
  skippedInvalid: string
  skippedLimit: string
}

export interface TagInputOptions {
  /** Controlled list of tag values. */
  value?: readonly string[]
  /** Initial tags when uncontrolled, and the value restored on form reset. */
  defaultValue?: readonly string[]
  /** Built-in value check. */
  type?: TagInputType
  /** Custom validator. Return `true`, `null`, `undefined`, or `''` to accept; `false` or a message to refuse. */
  validate?: (value: string) => boolean | string | null | undefined
  /** Transforms each candidate token before duplicate checking and validation. Defaults to `trim()`. */
  normalize?: (value: string) => string
  /** Characters that split typed or pasted text. Defaults to `[',', ';']`. */
  separators?: readonly string[]
  /** When false (default), duplicates are matched without regard to case. The form of an apostrophe never matters. */
  caseSensitive?: boolean
  /** Maximum number of tags allowed. */
  maxTags?: number
  /** Commit typed text when focus leaves the field. Defaults to `true`. */
  addOnBlur?: boolean
  labels?: Partial<TagInputLabels>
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

export interface TagInputRejection {
  value: string
  reason: 'duplicate' | 'invalid' | 'max'
  message: string
}

export interface TagInputCommitResult {
  changed: boolean
  value: string[]
  added: string[]
  rejected: TagInputRejection[]
}

export interface TagInputItemView {
  value: string
  index: number
  removeLabel: string
}

export interface TagInputView {
  tags: TagInputItemView[]
  values: string[]
  draft: string
  inputLabel: string | undefined
  listLabel: string
  describedBy: string | undefined
  error: string
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  atLimit: boolean
  status: string
}

const tagInputLabels = /* @__PURE__ */ labelTable<TagInputLabels>(({ t }) => ({
  field: t('tagInput.field', 'Tags'),
  list: t('tagInput.list', 'Added values'),
  remove: t('tagInput.remove', 'Remove {value}'),
  required: t('tagInput.required', 'Add at least one value.'),
  invalid: t('tagInput.invalid', '"{value}" is not a valid value. Check it and try again.'),
  invalidEmail: t('tagInput.invalidEmail', '"{value}" is not a valid email address.'),
  invalidUrl: t('tagInput.invalidUrl', '"{value}" is not a valid web address.'),
  duplicate: t('tagInput.duplicate', '"{value}" is already added.'),
  maxTags: t('tagInput.maxTags', 'You can add up to {max} values.'),
  added: t('tagInput.added', 'Added {value}.'),
  addedMany: t('tagInput.addedMany', 'Added {count} values.'),
  removed: t('tagInput.removed', 'Removed {value}.'),
  pasteSummary: t('tagInput.pasteSummary', 'Added {added}. Skipped {skipped}.'),
  skippedDuplicates: t('tagInput.skippedDuplicates', '{count} duplicate ({values})'),
  skippedInvalid: t('tagInput.skippedInvalid', '{count} invalid ({values})'),
  skippedLimit: t('tagInput.skippedLimit', '{count} over limit ({values})'),
}))

const defaultSeparators = [',', ';'] as const
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder)
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function isValidUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname.length > 0
  } catch {
    return false
  }
}

export function validateTagValue(
  value: string,
  type: TagInputType = 'text',
  custom?: (value: string) => boolean | string | null | undefined,
  labels: TagInputLabels = tagInputLabels(),
): string {
  if (type === 'email' && !emailPattern.test(value)) return fill(labels.invalidEmail, { value })
  if (type === 'url' && !isValidUrl(value)) return fill(labels.invalidUrl, { value })
  if (custom) {
    const result = custom(value)
    if (result === false) return fill(labels.invalid, { value })
    if (typeof result === 'string' && result.trim()) return result
  }
  return ''
}

export function splitTagText(text: string, separators: readonly string[] = defaultSeparators): string[] {
  const parts = separators.filter(Boolean).map(escapeRegExp)
  const pattern = new RegExp(`[\\r\\n\\t]${parts.length ? `|(?:${parts.join('|')})` : ''}`, 'g')
  return text.split(pattern).map(token => token.trim()).filter(Boolean)
}

function hasSplitBoundary(text: string, separators: readonly string[]): boolean {
  if (/[\r\n\t]/.test(text)) return true
  return separators.some(sep => sep.length > 0 && text.includes(sep))
}

function equalLists(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index])
}

/** Multi-value tag input state shared by every adapter. */
export class TagInputState {
  noValidate = false
  private options: TagInputOptions
  private readonly id: string
  private internalTags: string[]
  private lastRawTags: readonly string[] | undefined
  private draft = ''
  /** Kept as a question to the labels, so that a new language changes the words of a message that is shown. */
  private problem: ((labels: TagInputLabels) => string) | undefined
  private status = ''
  private touched = false

  constructor(id: string, options: TagInputOptions = {}) {
    this.id = id
    this.options = options
    this.internalTags = this.sanitizeInitial(options.defaultValue)
    this.lastRawTags = options.value
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get feedback(): string { return this.problem ? this.problem(this.labels) : '' }
  private get labels(): TagInputLabels { return tagInputLabels(this.options.labels, this.options.i18n) }
  private get separators(): readonly string[] { return this.options.separators ?? defaultSeparators }
  private get addOnBlur(): boolean { return this.options.addOnBlur !== false }

  hasSeparator(text: string): boolean { return hasSplitBoundary(text, this.separators) }

  get values(): string[] {
    return this.options.value !== undefined ? [...this.options.value] : [...this.internalTags]
  }

  sync(options: TagInputOptions): void {
    this.options = options
    if (options.value !== this.lastRawTags) {
      this.lastRawTags = options.value
    }
  }

  setValues(values: readonly string[]): void {
    this.internalTags = this.sanitizeInitial(values)
    this.problem = undefined
  }

  /** `composing` text belongs to an input method that has not finished, so it is only remembered. */
  input(text: string, composing = false): TagInputCommitResult {
    if (this.locked) return { changed: false, value: this.values, added: [], rejected: [] }
    this.draft = text
    this.problem = undefined
    if (!composing && hasSplitBoundary(text, this.separators)) {
      return this.commitMany(text, true)
    }
    return { changed: false, value: this.values, added: [], rejected: [] }
  }

  paste(text: string): TagInputCommitResult {
    if (this.locked) return { changed: false, value: this.values, added: [], rejected: [] }
    return this.commitMany(text, true)
  }

  commitDraft(): TagInputCommitResult {
    if (this.locked) return { changed: false, value: this.values, added: [], rejected: [] }
    if (!this.draft.trim()) {
      this.draft = ''
      return { changed: false, value: this.values, added: [], rejected: [] }
    }
    return this.commitMany(this.draft, false)
  }

  blur(): TagInputCommitResult {
    this.touched = true
    if (this.locked || !this.addOnBlur || !this.draft.trim()) {
      return { changed: false, value: this.values, added: [], rejected: [] }
    }
    return this.commitDraft()
  }

  removeAt(index: number): TagInputCommitResult {
    const current = this.values
    if (this.locked || index < 0 || index >= current.length) {
      return { changed: false, value: current, added: [], rejected: [] }
    }
    const removed = current[index]!
    const next = current.filter((_, i) => i !== index)
    this.problem = undefined
    this.status = fill(this.labels.removed, { value: removed })
    this.applyNext(next)
    return { changed: true, value: next, added: [], rejected: [] }
  }

  removeLast(): TagInputCommitResult {
    const current = this.values
    if (!current.length) return { changed: false, value: current, added: [], rejected: [] }
    return this.removeAt(current.length - 1)
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    this.internalTags = this.sanitizeInitial(this.options.defaultValue)
    this.draft = ''
    this.problem = undefined
    this.status = ''
    this.touched = false
  }

  get view(): TagInputView {
    const {
      errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby,
      description, required, maxTags,
    } = this.options
    const labels = this.labels
    const values = this.values
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const missing = required && !this.locked && values.length === 0 ? labels.required : ''
    const validation = this.feedback || (this.touched || behavior === 'aria' ? missing : '')
    const error = errorMessage || validation
    const fieldName = ariaLabel || label
    const listLabel = fieldName ? `${fieldName}: ${labels.list}` : labels.list
    const customValidity = behavior === 'native'
      ? (this.feedback || (required && !this.locked && values.length === 0 ? labels.required : ''))
      : ''

    return {
      tags: values.map((value, index) => ({
        value,
        index,
        removeLabel: fill(labels.remove, { value }),
      })),
      values,
      draft: this.draft,
      inputLabel: ariaLabelledby || (label && !ariaLabel) ? undefined : fieldName || labels.field,
      listLabel,
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      customValidity,
      behavior,
      locked: this.locked,
      atLimit: maxTags !== undefined && maxTags >= 0 && values.length >= maxTags,
      status: this.status,
    }
  }

  private normalize(value: string): string {
    return this.options.normalize ? this.options.normalize(value) : value.trim()
  }

  private keyOf(value: string): string {
    const text = normalizeApostrophes(value.normalize('NFC'))
    return this.options.caseSensitive ? text : text.toLocaleLowerCase()
  }

  private sanitizeInitial(values: readonly string[] | undefined): string[] {
    if (!values?.length) return []
    const seen = new Set<string>()
    const result: string[] = []
    for (const raw of values) {
      const normalized = this.normalize(raw)
      if (!normalized) continue
      const key = this.keyOf(normalized)
      if (seen.has(key)) continue
      seen.add(key)
      result.push(normalized)
    }
    return result
  }

  private applyNext(next: string[]): void {
    if (this.options.value === undefined) {
      this.internalTags = next
    }
  }

  private commitMany(rawText: string, clearDraftOnPartial: boolean): TagInputCommitResult {
    const labels = this.labels
    const tokens = splitTagText(rawText, this.separators)
    if (!tokens.length) {
      this.draft = ''
      return { changed: false, value: this.values, added: [], rejected: [] }
    }

    const current = this.values
    const seen = new Set(current.map(tag => this.keyOf(tag)))
    const next = [...current]
    const added: string[] = []
    const rejected: TagInputRejection[] = []
    const max = this.options.maxTags
    const full = (texts: TagInputLabels) => fill(texts.maxTags, { max: String(max) })
    const repeated = (value: string, texts: TagInputLabels) => fill(texts.duplicate, { value })
    const check = (value: string, texts: TagInputLabels) => validateTagValue(value, this.options.type, this.options.validate, texts)
    const describe = ({ reason, value, message }: TagInputRejection, texts: TagInputLabels) => reason === 'max' ? full(texts)
      : reason === 'duplicate' ? repeated(value, texts)
      : check(value, texts) || message

    for (const token of tokens) {
      const candidate = this.normalize(token)
      if (!candidate) continue
      if (max !== undefined && max >= 0 && next.length >= max) {
        rejected.push({ value: candidate, reason: 'max', message: full(labels) })
        continue
      }
      const key = this.keyOf(candidate)
      if (seen.has(key)) {
        rejected.push({ value: candidate, reason: 'duplicate', message: repeated(candidate, labels) })
        continue
      }
      const invalidMessage = check(candidate, labels)
      if (invalidMessage) {
        rejected.push({ value: candidate, reason: 'invalid', message: invalidMessage })
        continue
      }
      seen.add(key)
      next.push(candidate)
      added.push(candidate)
    }

    const changed = added.length > 0 && !equalLists(current, next)
    if (changed) this.applyNext(next)

    if (rejected.length === 0) {
      this.draft = ''
      this.problem = undefined
      if (added.length) {
        this.status = added.length === 1
          ? fill(labels.added, { value: added[0]! })
          : fill(labels.addedMany, { count: String(added.length) })
      }
    } else if (tokens.length === 1 && added.length === 0) {
      const only = rejected[0]!
      this.problem = texts => describe(only, texts)
      this.status = ''
      if (clearDraftOnPartial) this.draft = only.value
    } else {
      const skipped = (reason: TagInputRejection['reason'], template: string) => {
        const values = rejected.filter(item => item.reason === reason).map(item => item.value)
        if (!values.length) return []
        // A long list is cut: the message has to stay readable.
        const named = values.length > 3 ? `${values.slice(0, 3).join(', ')}…` : values.join(', ')
        return [fill(template, { count: String(values.length), values: named })]
      }
      const only = rejected.length === 1 && added.length === 0 ? rejected[0] : undefined
      this.draft = added.length > 0 || clearDraftOnPartial ? '' : rawText.trim()
      this.problem = texts => only ? describe(only, texts) : fill(texts.pasteSummary, {
        added: String(added.length),
        skipped: [
          ...skipped('duplicate', texts.skippedDuplicates),
          ...skipped('invalid', texts.skippedInvalid),
          ...skipped('max', texts.skippedLimit),
        ].join(', '),
      })
      // The error is a live region already.
      this.status = ''
    }

    return { changed, value: changed ? next : current, added, rejected }
  }
}

/** Syncs input value, native validity, and hidden form inputs for every tag. */
export function syncTagInput(root: HTMLElement, view: TagInputView, name?: string, disabled?: boolean): void {
  const input = root.querySelector<HTMLInputElement>('.tag-input-input')
  if (input) {
    if (input.value !== view.draft) input.value = view.draft
    input.setCustomValidity(view.customValidity)
  }
  const valuesHost = root.querySelector<HTMLElement>('.tag-input-values')
  if (!valuesHost) return
  if (!name || disabled || view.values.length === 0) {
    if (valuesHost.childElementCount > 0) valuesHost.replaceChildren()
    return
  }
  const existing = [...valuesHost.querySelectorAll<HTMLInputElement>('input[type="hidden"]')]
  const matches = existing.length === view.values.length
    && existing.every((el, idx) => el.name === name && el.value === view.values[idx] && !el.disabled)
  if (matches) return
  const fragment = document.createDocumentFragment()
  for (const val of view.values) {
    const hidden = document.createElement('input')
    hidden.type = 'hidden'
    hidden.className = 'tag-input-value'
    hidden.name = name
    hidden.value = val
    fragment.append(hidden)
  }
  valuesHost.replaceChildren(fragment)
}

export interface TagInputBinding {
  name(): string | undefined
  disabled(): boolean
  onValueChange(value: string[]): void
  onReject?(rejected: TagInputRejection[]): void
  render(): void
}

/** Connects native DOM events inside `root` to `TagInputState`. Returns cleanup. */
export function connectTagInput(root: HTMLElement, state: TagInputState, binding: TagInputBinding): () => void {
  const events = new AbortController()
  const { signal } = events

  const syncForm = () => syncTagInput(root, state.view, binding.name(), binding.disabled())
  const inputEl = () => root.querySelector<HTMLInputElement>('.tag-input-input')
  const removeButtons = () => [...root.querySelectorAll<HTMLButtonElement>('.tag-input-remove')]

  const finish = (result?: TagInputCommitResult, focusTarget?: 'input' | number) => {
    syncForm()
    if (result?.changed) binding.onValueChange(result.value)
    if (result?.rejected.length) binding.onReject?.(result.rejected)
    binding.render()
    if (focusTarget === undefined) return
    focusAfterRender(signal, () => {
      const buttons = removeButtons()
      if (focusTarget === 'input') return inputEl()
      return buttons.length === state.values.length ? buttons[focusTarget] ?? buttons.at(-1) ?? inputEl() : undefined
    })
  }

  root.addEventListener('input', event => {
    if (!(event.target instanceof HTMLInputElement) || !event.target.classList.contains('tag-input-input')) return
    finish(state.input(event.target.value, event instanceof InputEvent && event.isComposing))
  }, { signal })
  // Chrome sends the last `input` before the composition ends.
  root.addEventListener('compositionend', event => {
    if (!(event.target instanceof HTMLInputElement) || !event.target.classList.contains('tag-input-input')) return
    finish(state.input(event.target.value))
  }, { signal })

  root.addEventListener('paste', event => {
    if (!(event.target instanceof HTMLInputElement) || !event.target.classList.contains('tag-input-input')) return
    const pasted = event.clipboardData?.getData('text')
    if (!pasted) return
    const combined = event.target.value
      ? `${event.target.value.slice(0, event.target.selectionStart ?? event.target.value.length)}${pasted}${event.target.value.slice(event.target.selectionEnd ?? event.target.value.length)}`
      : pasted
    if (state.hasSeparator(pasted)) {
      event.preventDefault()
      finish(state.paste(combined), 'input')
    }
  }, { signal })

  root.addEventListener('keydown', event => {
    // Safari reports the Enter that ends a composition as key code 229.
    if (event.isComposing || event.keyCode === 229 || event.altKey || event.ctrlKey || event.metaKey) return
    const target = event.target
    if (target instanceof HTMLInputElement && target.classList.contains('tag-input-input')) {
      if (event.key === 'Enter') {
        if (target.value.trim()) {
          event.preventDefault()
          finish(state.commitDraft(), 'input')
        }
        return
      }
      if (event.key === 'Backspace' && target.value === '' && target.selectionStart === 0 && target.selectionEnd === 0) {
        // Holding the key to clear typed text must not go on to delete the tags.
        if (state.values.length > 0 && !event.repeat) {
          event.preventDefault()
          finish(state.removeLast(), 'input')
        }
        return
      }
      if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && target.selectionStart === 0 && target.selectionEnd === 0) {
        const step = inlineArrowStep(event.key, root)
        if (step === -1) {
          const buttons = removeButtons()
          if (buttons.length > 0) {
            event.preventDefault()
            buttons[buttons.length - 1]!.focus()
          }
        }
      }
      return
    }
    if (target instanceof HTMLButtonElement && target.classList.contains('tag-input-remove')) {
      const index = Number(target.dataset.tagIndex)
      if (!Number.isInteger(index)) return
      if (event.key === 'Backspace' || event.key === 'Delete') {
        event.preventDefault()
        finish(state.removeAt(index), index)
        return
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        const step = inlineArrowStep(event.key, root)
        if (!step) return
        const buttons = removeButtons()
        const nextIndex = index + step
        event.preventDefault()
        if (nextIndex >= 0 && nextIndex < buttons.length) {
          buttons[nextIndex]!.focus()
        } else if (nextIndex >= buttons.length) {
          inputEl()?.focus()
        }
      }
    }
  }, { signal })

  root.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null
    if (!target) return
    const removeBtn = target.closest<HTMLButtonElement>('.tag-input-remove')
    if (removeBtn && root.contains(removeBtn)) {
      const index = Number(removeBtn.dataset.tagIndex)
      if (Number.isInteger(index)) {
        finish(state.removeAt(index), index)
      }
      return
    }
    if (target.closest('.tag-input-box') && !target.closest('button, input')) {
      inputEl()?.focus()
    }
  }, { signal })

  connectFieldLifecycle(root, signal, {
    leave: () => {
      finish(state.blur())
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

  syncForm()
  return () => events.abort()
}
