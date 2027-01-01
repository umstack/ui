import { mergeAriaIds } from './a11y.js'
import { connectEditSettling, connectFieldRender, fieldRendered, PendingEdit } from './field-edit.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { transliterateUkrainian } from './transliterate.js'
import type { ValidationBehavior } from './types.js'

export interface SlugFieldLabels {
  field: string
  followTitle: string
  followingStatus: string
  required: string
  invalid: string
  /** `{max}` is the longest accepted address. */
  tooLong: string
  /** Shown when the title has no letters that this field can turn into an address. */
  titleUnusable: string
}

export interface SlugFieldOptions {
  /** Controlled slug value. The owner is asked to accept each address derived from `source`. */
  value?: string
  /** Initial slug when uncontrolled. A non-empty `value` or `defaultValue` is kept until the user edits it. */
  defaultValue?: string
  /** Source title text to derive the slug from until the user edits the slug manually. */
  source?: string
  /** Fixed URL prefix displayed before the slug (e.g. `"https://courses.edu.ua/"`). */
  prefix?: string
  /** Longest address, generated or typed (defaults to `80`). `0` turns the limit off. */
  maxLength?: number
  labels?: Partial<SlugFieldLabels>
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

export interface SlugFieldView {
  value: string
  prefix: string
  following: boolean
  canFollowAgain: boolean
  followLabel: string
  inputLabel: string | undefined
  describedBy: string | undefined
  error: string
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  status: string
}

const slugFieldLabels = /* @__PURE__ */ labelTable<SlugFieldLabels>(({ t }) => ({
  field: t('slugField.field', 'Web address slug'),
  followTitle: t('slugField.followTitle', 'Follow title'),
  followingStatus: t('slugField.followingStatus', 'Web address now follows the title.'),
  required: t('slugField.required', 'Enter a web address slug.'),
  invalid: t('slugField.invalid', 'Use only lowercase Latin letters, numbers, and hyphens.'),
  tooLong: t('slugField.tooLong', 'Use {max} characters or fewer.'),
  titleUnusable: t('slugField.titleUnusable', 'This title cannot be turned into an address. Type one in Latin letters.'),
}))

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Letters that Unicode does not take apart into a Latin letter and a mark, and Cyrillic ones that Ukrainian lacks. */
const otherLetters: Readonly<Record<string, string>> = {
  ł: 'l', ø: 'o', đ: 'd', ð: 'd', ħ: 'h', ı: 'i', ß: 'ss', æ: 'ae', œ: 'oe', þ: 'th',
  ё: 'yo', ы: 'y', э: 'e', ъ: '', ў: 'u',
}

/**
 * Converts a title (including Ukrainian or accented Latin text) into a clean URL slug.
 * A long title is cut between words. Text in an alphabet without a Latin spelling here gives an empty slug.
 */
export function slugifyTitle(title: string, maxLength = 80): string {
  const slug = transliterateUkrainian(title)
    .toLowerCase()
    .normalize('NFC')
    .replace(/[łøđðħıßæœþёыэъў]/g, letter => otherLetters[letter]!)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    // "O'Brien" is one word.
    .replace(/([a-z0-9])['’‘ʼ`´](?=[a-z0-9])/g, '$1')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (maxLength <= 0 || slug.length <= maxLength) return slug
  const cut = slug.slice(0, maxLength + 1)
  // One very long word has no better place to end.
  return cut.includes('-') ? cut.slice(0, cut.lastIndexOf('-')) : slug.slice(0, maxLength)
}

/** Web address slug state that derives from `source` until manually edited, with optional re-sync. */
export class SlugFieldState {
  noValidate = false
  private options: SlugFieldOptions
  private readonly id: string
  private internalValue = ''
  private following = true
  private readonly edit: PendingEdit<string>
  private ownedValue: string | undefined
  /** The derived slug the owner was last asked to accept. Asked once, so a refusal does not start a loop. */
  private asked: string | undefined
  /** An address that existed before this visit. Its format is not judged until someone edits it. */
  private saved = ''
  private status = ''
  private touched = false

  constructor(id: string, options: SlugFieldOptions = {}) {
    this.id = id
    this.options = options
    this.ownedValue = options.value
    this.edit = new PendingEdit(options.value)
    this.start(options.value ?? options.defaultValue ?? '')
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): SlugFieldLabels { return slugFieldLabels(this.options.labels, this.options.i18n) }
  private get derived(): string { return slugifyTitle(this.options.source ?? '', this.options.maxLength) }

  get isFollowing(): boolean { return this.following }

  get value(): string {
    if (this.options.value !== undefined) return this.edit.read(this.options.value)
    return this.following && !this.locked ? this.derived : this.internalValue
  }

  /** An address that already exists is kept: links to the page would break if it followed a new title. */
  private start(value: string): void {
    this.saved = value
    this.asked = undefined
    this.following = value === ''
    this.internalValue = value || this.derived
  }

  sync(options: SlugFieldOptions): void {
    this.options = options
    this.edit.sync(options.value)
    if (options.value !== this.ownedValue) {
      const previous = this.ownedValue
      this.ownedValue = options.value
      // Not an answer to a request: a saved record arrived, or the owner chose an address.
      const answered = options.value === this.asked || options.value === this.internalValue
      if (options.value !== undefined && previous !== undefined && !answered) this.start(options.value)
      if (options.value !== undefined) this.internalValue = options.value
    }
  }

  setValue(value: string): void { this.start(value) }

  /**
   * Applies a changed title after a render. Returns the new slug when the owner has to be told about it.
   * Rendering itself must not call the owner, so adapters reach this through `connectSlugField`.
   */
  followTitle(): string | undefined {
    if (!this.following || this.locked) return
    const { derived } = this
    if (this.options.value === undefined) {
      if (derived === this.internalValue) return
      this.internalValue = derived
      return derived
    }
    const known = derived === this.options.value || derived === this.asked
    this.asked = derived
    return known ? undefined : derived
  }

  /** Records a manual user edit and stops following `source`. */
  input(text: string): { changed: boolean; value: string } {
    if (this.locked) return { changed: false, value: this.value }
    this.following = false
    this.status = ''
    return this.change(text)
  }

  /** Forgets an edit that the owner did not accept. Returns true when there was one. */
  dropEdit(): boolean { return this.edit.drop() }

  /** Re-enables following `source` and updates the slug immediately. */
  followSource(): { changed: boolean; value: string } {
    if (this.locked) return { changed: false, value: this.value }
    this.following = true
    this.status = this.labels.followingStatus
    this.asked = this.derived
    return this.change(this.derived)
  }

  private change(value: string): { changed: boolean; value: string } {
    if (value === this.value) return { changed: false, value }
    this.internalValue = value
    if (this.options.value !== undefined) this.edit.request(value)
    return { changed: true, value }
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    this.edit.drop()
    this.start(this.options.value ?? this.options.defaultValue ?? '')
    this.status = ''
    this.touched = false
  }

  private problem(value: string): string {
    const { labels } = this
    const { required, source = '', maxLength = 80 } = this.options
    if (this.locked) return ''
    if (!value.trim()) {
      if (!required) return ''
      return this.following && source.trim() && !this.derived ? labels.titleUnusable : labels.required
    }
    if (value === this.saved) return ''
    if (!slugPattern.test(value)) return labels.invalid
    return maxLength > 0 && value.length > maxLength ? labels.tooLong.replace('{max}', String(maxLength)) : ''
  }

  get view(): SlugFieldView {
    const {
      prefix = '', source = '', label, ariaLabel, ariaLabelledby,
      ariaDescribedby, description, errorMessage,
    } = this.options
    const labels = this.labels
    const value = this.value
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const problem = this.problem(value)
    // A title that gives no address is explained at once: the person would wait for one that never appears.
    const error = errorMessage || (this.touched || behavior === 'aria' || problem === labels.titleUnusable ? problem : '')
    const customValidity = behavior === 'native' ? problem : ''
    const fieldName = ariaLabel || label

    return {
      value,
      prefix,
      following: this.following,
      canFollowAgain: !this.locked && !this.following && source.trim().length > 0,
      followLabel: labels.followTitle,
      inputLabel: ariaLabelledby || (label && !ariaLabel) ? undefined : fieldName || labels.field,
      describedBy: mergeAriaIds(
        ariaDescribedby,
        prefix ? `${this.id}-prefix` : undefined,
        description ? `${this.id}-description` : undefined,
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

export function syncSlugField(root: HTMLElement, view: SlugFieldView): void {
  const input = root.querySelector<HTMLInputElement>('.slug-field-input')
  if (input) {
    if (input.value !== view.value) input.value = view.value
    input.setCustomValidity(view.customValidity)
  }
  fieldRendered(root)
}

export interface SlugFieldBinding {
  onValueChange(value: string): void
  render(): void
}

export function connectSlugField(root: HTMLElement, state: SlugFieldState, binding: SlugFieldBinding): () => void {
  const events = new AbortController()
  const { signal } = events

  const finish = (change?: { changed: boolean; value: string }) => {
    syncSlugField(root, state.view)
    if (change?.changed) binding.onValueChange(change.value)
    binding.render()
  }

  const settleEdit = connectEditSettling(signal, () => { if (state.dropEdit()) finish() })
  let following = false
  const followTitle = () => {
    if (following) return
    following = true
    queueMicrotask(() => {
      following = false
      if (signal.aborted) return
      const value = state.followTitle()
      if (value !== undefined) finish({ changed: true, value })
    })
  }
  connectFieldRender(root, signal, followTitle)

  root.addEventListener('input', event => {
    if (!(event.target instanceof HTMLInputElement) || !event.target.classList.contains('slug-field-input')) return
    finish(state.input(event.target.value))
    settleEdit()
  }, { signal })

  root.addEventListener('click', event => {
    const btn = event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>('.slug-field-follow')
      : null
    if (!btn || !root.contains(btn) || btn.disabled) return
    // The button is about to disappear.
    root.querySelector<HTMLInputElement>('.slug-field-input')?.focus()
    finish(state.followSource())
    settleEdit()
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

  syncSlugField(root, state.view)
  return () => events.abort()
}
