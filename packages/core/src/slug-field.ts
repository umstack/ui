import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { ValidationBehavior } from './types.js'

export interface SlugFieldLabels {
  field: string
  followTitle: string
  followingStatus: string
  manualStatus: string
  required: string
  invalid: string
}

export interface SlugFieldOptions {
  /** Controlled slug value. */
  value?: string
  /** Initial slug when uncontrolled. Setting a non-empty defaultValue starts in manual mode unless empty. */
  defaultValue?: string
  /** Source title text to derive the slug from until the user edits the slug manually. */
  source?: string
  /** Fixed URL prefix displayed before the slug (e.g. `"https://courses.edu.ua/"`). */
  prefix?: string
  /** Maximum length of generated slugs (defaults to `80`). */
  maxLength?: number
  labels?: Partial<SlugFieldLabels>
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

const defaultLabels: SlugFieldLabels = {
  field: 'Web address slug',
  followTitle: 'Follow title',
  followingStatus: 'Web address now follows the title.',
  manualStatus: 'Manual web address kept.',
  required: 'Enter a web address slug.',
  invalid: 'Use only lowercase letters, numbers, and hyphens.',
}

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

// Private Ukrainian-to-Latin transliteration (KMU Resolution #55) used until the "languages" group lands.
const uaInitial: Record<string, string> = {
  є: 'ye', ї: 'yi', й: 'y', ю: 'yu', я: 'ya',
}
const uaRegular: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z',
  и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p',
  р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh',
  щ: 'shch', ь: '', ю: 'iu', я: 'ia',
}

function transliterateUkrainianToLatin(input: string): string {
  const lower = input.toLowerCase().replace(/['’‘ʼʹ`]/g, '')
  let out = ''
  let wordStart = true
  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i]!
    if (ch === 'з' && lower[i + 1] === 'г') {
      out += 'zgh'
      i++
      wordStart = false
      continue
    }
    if (wordStart && ch in uaInitial) {
      out += uaInitial[ch]!
      wordStart = false
      continue
    }
    if (ch in uaRegular) {
      out += uaRegular[ch]!
      wordStart = false
      continue
    }
    out += ch
    wordStart = !/[a-z0-9\p{L}]/u.test(ch)
  }
  return out
}

/** Converts a title (including Ukrainian or accented Latin text) into a clean URL slug. */
export function slugifyTitle(title: string, maxLength = 80): string {
  const ascii = transliterateUkrainianToLatin(title)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (maxLength > 0 && ascii.length > maxLength) {
    return ascii.slice(0, maxLength).replace(/-+$/g, '')
  }
  return ascii
}

/** Web address slug state that derives from `source` until manually edited, with optional re-sync. */
export class SlugFieldState {
  noValidate = false
  private options: SlugFieldOptions
  private readonly id: string
  private internalValue: string
  private following: boolean
  private lastSource: string
  private status = ''
  private touched = false

  constructor(id: string, options: SlugFieldOptions = {}) {
    this.id = id
    this.options = options
    this.lastSource = options.source ?? ''
    if (options.defaultValue !== undefined && options.defaultValue !== '') {
      this.internalValue = options.defaultValue
      this.following = false
    } else {
      this.following = true
      this.internalValue = options.source ? slugifyTitle(options.source, options.maxLength) : ''
    }
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): SlugFieldLabels { return { ...defaultLabels, ...this.options.labels } }

  get isFollowing(): boolean { return this.following }

  get value(): string {
    return this.options.value !== undefined ? this.options.value : this.internalValue
  }

  /** Syncs props and derives a new slug from `source` when following. Returns `{ changed, value }` if derived changed. */
  sync(options: SlugFieldOptions): { changed: boolean; value: string } {
    this.options = options
    const nextSource = options.source ?? ''
    if (nextSource !== this.lastSource) {
      this.lastSource = nextSource
      if (this.following && !this.locked) {
        const derived = slugifyTitle(nextSource, options.maxLength)
        const current = this.value
        if (options.value === undefined) this.internalValue = derived
        if (derived !== current) return { changed: true, value: derived }
      }
    }
    return { changed: false, value: this.value }
  }

  setValue(value: string): void {
    this.internalValue = value
    this.following = value === ''
  }

  /** Records a manual user edit and stops following `source`. */
  input(text: string): { changed: boolean; value: string } {
    if (this.locked) return { changed: false, value: this.value }
    this.following = false
    this.status = ''
    if (text === this.value) return { changed: false, value: text }
    if (this.options.value === undefined) this.internalValue = text
    return { changed: true, value: text }
  }

  /** Re-enables following `source` and updates the slug immediately. */
  followSource(): { changed: boolean; value: string } {
    if (this.locked) return { changed: false, value: this.value }
    this.following = true
    const derived = slugifyTitle(this.options.source ?? '', this.options.maxLength)
    const changed = derived !== this.value
    if (this.options.value === undefined) this.internalValue = derived
    this.status = this.labels.followingStatus
    return { changed, value: derived }
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    if (this.options.defaultValue !== undefined && this.options.defaultValue !== '') {
      this.internalValue = this.options.defaultValue
      this.following = false
    } else {
      this.following = true
      this.internalValue = this.options.source ? slugifyTitle(this.options.source, this.options.maxLength) : ''
    }
    this.status = ''
    this.touched = false
  }

  get view(): SlugFieldView {
    const {
      prefix = '', source = '', label, ariaLabel, ariaLabelledby,
      ariaDescribedby, description, errorMessage, required,
    } = this.options
    const labels = this.labels
    const value = this.value
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const missing = required && !this.locked && value.trim().length === 0 ? labels.required : ''
    const badFormat = !this.locked && value.length > 0 && !slugPattern.test(value) ? labels.invalid : ''
    const problem = badFormat || missing
    const error = errorMessage || (this.touched || behavior === 'aria' ? problem : '')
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
  if (!input) return
  if (input.value !== view.value) input.value = view.value
  input.setCustomValidity(view.customValidity)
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

  root.addEventListener('input', event => {
    if (!(event.target instanceof HTMLInputElement) || !event.target.classList.contains('slug-field-input')) return
    finish(state.input(event.target.value))
  }, { signal })

  root.addEventListener('click', event => {
    const btn = event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>('.slug-field-follow')
      : null
    if (!btn || !root.contains(btn) || btn.disabled) return
    finish(state.followSource())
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
