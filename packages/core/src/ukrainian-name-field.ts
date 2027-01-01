import { mergeAriaIds } from './a11y.js'
import { connectEditSettling, PendingEdit } from './field-edit.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { normalizeApostrophes } from './search-text.js'
import type { ValidationBehavior } from './types.js'

export interface UkrainianNameValue {
  surname: string
  firstName: string
  patronymic: string
}

export interface UkrainianNameFieldLabels {
  group: string
  surname: string
  firstName: string
  patronymic: string
  patronymicHint: string
  required: string
  /** Shown beside the undo button after a pasted full name was split. */
  pastedFullName: string
  undoPaste: string
  pasteUndone: string
}

export interface UkrainianNameFieldOptions {
  value?: Partial<UkrainianNameValue>
  defaultValue?: Partial<UkrainianNameValue>
  name?: string
  labels?: Partial<UkrainianNameFieldLabels>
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

export interface UkrainianNamePartView {
  key: keyof UkrainianNameValue
  id: string
  name: string
  label: string
  value: string
  autocomplete: string
  required: boolean
  hint: string | undefined
  customValidity: string
  invalid: boolean
  describedBy: string | undefined
}

export interface UkrainianNameFieldView {
  value: UkrainianNameValue
  parts: UkrainianNamePartView[]
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  behavior: ValidationBehavior
  locked: boolean
  /** Visible text about the last paste, announced politely. */
  status: string
  canUndo: boolean
  undoLabel: string
}

const ukrainianNameFieldLabels = /* @__PURE__ */ labelTable<UkrainianNameFieldLabels>(({ t }) => ({
  group: t('nameField.group', 'Full name'),
  surname: t('nameField.surname', 'Surname'),
  firstName: t('nameField.firstName', 'First name'),
  patronymic: t('nameField.patronymic', 'Patronymic'),
  patronymicHint: t('nameField.patronymicHint', 'Optional'),
  required: t('nameField.required', 'Enter surname and first name.'),
  pastedFullName: t('nameField.pastedFullName', 'Full name split into parts. Check each one.'),
  undoPaste: t('nameField.undoPaste', 'Undo split'),
  pasteUndone: t('nameField.pasteUndone', 'The text is back in one field.'),
}))

type NamePart = keyof UkrainianNameValue

const nameParts = ['surname', 'firstName', 'patronymic'] as const
const partTokens: Readonly<Record<NamePart, string>> = {
  surname: 'family-name',
  firstName: 'given-name',
  patronymic: 'additional-name',
}

/** Frequent first names. They only tell which of two words is the surname; an unknown name is never an error. */
const firstNames = "|олександр|олександра|олексій|олена|олеся|олег|ольга|оксана|остап|орест|анна|ганна|андрій|анастасія|антон|артем"
  + "|алла|аліна|аліса|анатолій|ангеліна|богдан|богдана|борис|вадим|валентин|валентина|валерій|валерія|василь|віктор|вікторія|віра"
  + "|віталій|владислав|владислава|володимир|в'ячеслав|галина|геннадій|георгій|григорій|дарина|дар'я|данило|денис|діана|дмитро"
  + "|євген|євгенія|єва|єлизавета|єгор|захар|зоряна|зоя|злата|іван|іванна|ігор|ілля|інна|ірина|катерина|кароліна|кирило|костянтин"
  + "|ксенія|лариса|леонід|леся|лев|лілія|любов|людмила|любомир|макар|максим|маргарита|марина|марія|мар'яна|матвій|микита|микола"
  + "|мирослав|мирослава|михайло|надія|назар|наталія|наталя|ніна|ніка|павло|петро|поліна|раїса|роман|романа|руслан|руслана|світлана"
  + "|сергій|соломія|софія|станіслав|степан|тамара|тарас|тетяна|тимофій|тимур|уляна|федір|христина|юлія|юрій|яна|ярина|ярослав"
  + "|ярослава|яків|"

const isFirstName = (word: string) => firstNames.includes(`|${normalizeApostrophes(word.toLowerCase())}|`)
const isPatronymic = (word: string) => /(?:[оеє]вич|[іїє]вна|ілліч|кузьмич|лукич|хомич)$/i.test(word)
/** `Абрамович` can be a surname, but nobody has the surname `Петрівна`. */
const isFemalePatronymic = (word: string) => /[іїє]вна$/i.test(word)
const isSurname = (word: string) => /(?:[еє]нко|[сцз]ьк(?:ий|а)|чук|щук|юк|ишин|айло|ейко)$/i.test(word)

/**
 * Splits a pasted full name into parts, in the order "surname, first name, patronymic" or "first name, patronymic, surname".
 * The words themselves have to show which one is the surname. Returns `null` when they do not: a name left
 * in one field is easy to see, and a surname in the wrong field is not.
 */
export function splitUkrainianFullName(raw: string): UkrainianNameValue | null {
  const words = (text: string) => text.split(/[\s;]+/).filter(Boolean)
  // "Квітка - Основ’яненко" is one surname.
  const text = raw.normalize('NFC').replace(/(\p{L})\s*[-‐‑–—]\s*(?=\p{L})/gu, '$1-').trim()
  const sections = text.split(',').map(words)
  const [first = [], second = []] = sections
  if (sections.length > 1) {
    // A comma follows a surname, even a double one.
    const clear = sections.length === 2 && first.length > 0 && second.length > 0 && second.length <= 3
    return clear ? { surname: first.join(' '), firstName: second[0]!, patronymic: second.slice(1).join(' ') } : null
  }
  const [a = '', b = '', c = ''] = first
  if (first.length === 3) {
    if (isPatronymic(b)) return isPatronymic(a) ? null : { firstName: a, patronymic: b, surname: c }
    return isPatronymic(c) ? { surname: a, firstName: b, patronymic: c } : null
  }
  if (first.length !== 2 || isFemalePatronymic(a)) return null
  if (isFemalePatronymic(b)) return { surname: '', firstName: a, patronymic: b }
  // `Тарас Григорович` may be a first name with a patronymic or with a surname.
  if (isPatronymic(b)) return null
  const reads = (test: (word: string) => boolean) => Number(test(b)) - Number(test(a))
  const order = reads(isFirstName) || -reads(isSurname)
  if (!order) return null
  return order > 0 ? { surname: a, firstName: b, patronymic: '' } : { surname: b, firstName: a, patronymic: '' }
}

function normalizeName(input: Partial<UkrainianNameValue> | undefined): UkrainianNameValue {
  return {
    surname: input?.surname ?? '',
    firstName: input?.firstName ?? '',
    patronymic: input?.patronymic ?? '',
  }
}

const sameName = (first: Partial<UkrainianNameValue>, second: Partial<UkrainianNameValue>) => {
  const [a, b] = [normalizeName(first), normalizeName(second)]
  return nameParts.every(part => a[part] === b[part])
}

/** Structured Ukrainian name field (surname, first name, optional patronymic) with paste splitting. */
export class UkrainianNameFieldState {
  noValidate = false
  private options: UkrainianNameFieldOptions
  private readonly id: string
  private internalValue: UkrainianNameValue
  private status = ''
  private touched = false
  private readonly edit: PendingEdit<Partial<UkrainianNameValue>>
  private undoable: { value: UkrainianNameValue; part: NamePart } | undefined

  constructor(id: string, options: UkrainianNameFieldOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = normalizeName(options.defaultValue)
    this.edit = new PendingEdit(options.value, sameName)
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): UkrainianNameFieldLabels { return ukrainianNameFieldLabels(this.options.labels, this.options.i18n) }

  get value(): UkrainianNameValue {
    return this.options.value !== undefined ? normalizeName(this.edit.read(this.options.value)) : { ...this.internalValue }
  }

  sync(options: UkrainianNameFieldOptions): void {
    this.options = options
    this.edit.sync(options.value)
  }

  setValue(value: Partial<UkrainianNameValue>): void {
    this.internalValue = normalizeName(value)
  }

  updatePart(part: NamePart, text: string): { changed: boolean; value: UkrainianNameValue } {
    const current = this.value
    if (this.locked || current[part] === text) return { changed: false, value: current }
    this.undoable = undefined
    this.status = ''
    return this.change({ ...current, [part]: text })
  }

  /**
   * Splits a full name pasted into `part`. Parts that already hold other text are never overwritten:
   * then, and when the order of the words is unclear, `handled` is false and the browser pastes as usual.
   */
  pasteFullName(raw: string, part: NamePart = 'surname'): { changed: boolean; handled: boolean; value: UkrainianNameValue } {
    const current = this.value
    const split = this.locked ? null : splitUkrainianFullName(raw)
    const free = (key: NamePart) => key === part || !split![key] || !current[key].trim() || current[key] === split![key]
    if (!split || !nameParts.every(free)) return { changed: false, handled: false, value: current }
    // The part under the caret is replaced, unless the text names other parts only.
    const next = { ...current }
    for (const key of nameParts) if (split[key]) next[key] = split[key]
    this.undoable = { value: { ...current, [part]: raw.trim().replace(/\s+/g, ' ') }, part }
    this.status = this.labels.pastedFullName
    return { ...this.change(next), handled: true }
  }

  /** Puts the pasted text back into the field it was pasted into, and returns that field for the focus. */
  undoPaste(): { changed: boolean; value: UkrainianNameValue; part?: NamePart } {
    if (this.locked || !this.undoable) return { changed: false, value: this.value }
    const { value, part } = this.undoable
    this.undoable = undefined
    this.status = this.labels.pasteUndone
    return { ...this.change(value), part }
  }

  /** Forgets an edit that the owner did not accept. Returns true when there was one. */
  dropEdit(): boolean {
    if (!this.edit.drop()) return false
    this.undoable = undefined
    this.status = ''
    return true
  }

  private change(next: UkrainianNameValue): { changed: boolean; value: UkrainianNameValue } {
    if (sameName(next, this.value)) return { changed: false, value: next }
    if (this.options.value === undefined) this.internalValue = next
    else this.edit.request(next)
    return { changed: true, value: next }
  }

  showValidation(): void {
    this.touched = true
  }

  reset(): void {
    this.internalValue = normalizeName(this.options.defaultValue)
    this.edit.drop()
    this.undoable = undefined
    this.status = ''
    this.touched = false
  }

  get view(): UkrainianNameFieldView {
    const {
      name, label, ariaLabel, ariaLabelledby,
      ariaDescribedby, description, errorMessage, required, disabled,
    } = this.options
    const labels = this.labels
    const value = this.value
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const visible = this.touched || behavior === 'aria'
    // A patronymic is never required: some people do not have one.
    const missing = nameParts.map(key => !!required && !this.locked && key !== 'patronymic' && !value[key].trim())
    const error = errorMessage || (visible && missing.includes(true) ? labels.required : '')

    const parts = nameParts.map((key, index): UkrainianNamePartView => {
      const invalid = visible && missing[index]!
      return {
        key,
        id: `${this.id}-${key}`,
        name: name ? `${name}[${key}]` : key,
        label: labels[key],
        value: value[key],
        autocomplete: partTokens[key],
        required: !!required && !disabled && key !== 'patronymic',
        hint: key === 'patronymic' ? labels.patronymicHint : undefined,
        // `required` alone would accept a control that holds only spaces.
        customValidity: behavior === 'native' && missing[index] ? labels.required : '',
        invalid,
        describedBy: invalid ? `${this.id}-error` : undefined,
      }
    })

    return {
      value,
      parts,
      groupLabel: ariaLabel || (!label && !ariaLabelledby ? labels.group : undefined),
      groupLabelledby: ariaLabelledby || (label && !ariaLabel ? `${this.id}-label` : undefined),
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      behavior,
      locked: this.locked,
      status: this.status,
      canUndo: !this.locked && this.undoable !== undefined,
      undoLabel: labels.undoPaste,
    }
  }
}

export function syncUkrainianNameField(root: HTMLElement, view: UkrainianNameFieldView): void {
  for (const part of view.parts) {
    const input = root.querySelector<HTMLInputElement>(`.uk-name-input[data-name-part="${part.key}"]`)
    if (!input) continue
    if (input.value !== part.value) input.value = part.value
    input.setCustomValidity(part.customValidity)
  }
}

export interface UkrainianNameFieldBinding {
  onValueChange(value: UkrainianNameValue): void
  render(): void
}

export function connectUkrainianNameField(
  root: HTMLElement,
  state: UkrainianNameFieldState,
  binding: UkrainianNameFieldBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events

  const finish = (change?: { changed: boolean; value: UkrainianNameValue }) => {
    syncUkrainianNameField(root, state.view)
    if (change?.changed) binding.onValueChange(change.value)
    binding.render()
  }

  const settleEdit = connectEditSettling(signal, () => { if (state.dropEdit()) finish() })

  root.addEventListener('input', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('uk-name-input')) return
    const part = target.dataset.namePart as keyof UkrainianNameValue | undefined
    if (!part) return
    finish(state.updatePart(part, target.value))
    settleEdit()
  }, { signal })

  root.addEventListener('paste', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('uk-name-input')) return
    const part = target.dataset.namePart as NamePart | undefined
    const pasted = event.clipboardData?.getData('text')
    // Text pasted into the middle of a word adds to it.
    const replaces = !target.value.trim() || (target.selectionStart === 0 && target.selectionEnd === target.value.length)
    if (!pasted || !part || !replaces) return
    const result = state.pasteFullName(pasted, part)
    if (!result.handled) return
    event.preventDefault()
    finish(result)
    settleEdit()
  }, { signal })

  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('.uk-name-undo') : null
    if (!button || !root.contains(button)) return
    const result = state.undoPaste()
    // The button is about to disappear.
    if (result.part) root.querySelector<HTMLInputElement>(`.uk-name-input[data-name-part="${result.part}"]`)?.focus()
    finish(result)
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

  syncUkrainianNameField(root, state.view)
  return () => events.abort()
}
