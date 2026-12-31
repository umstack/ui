import { LiveStatus } from './live-status.js'
import { mergeAriaIds } from './a11y.js'
import type { I18nContextValue } from './i18n/context.js'
import { observeInteractOutside } from './interact-outside.js'
import {
  formatPhoneEntry,
  isMainPhoneCountry,
  phoneCallingCode,
  phoneCountryCodes,
  phoneDigits,
  readPhoneEntry,
} from './phone.js'
import type { PhoneNumber } from './phone.js'
import { alternateSearchText, foldSearchText } from './search-text.js'
import type { ValidationBehavior } from './types.js'

/** Every string the component adds. Replace them to translate the control. */
export interface PhoneFieldLabels {
  /** Name of the field when the application supplies none. */
  field: string
  country: string
  noCountry: string
  search: string
  empty: string
  /** Number of countries that match the search, spoken by screen readers. */
  results: (count: number) => string
  required: string
  countryRequired: string
  unknownCountry: string
  unavailable: string
  tooShort: string
  tooLong: string
}

export interface PhoneFieldOptions {
  /** International number such as `+380671234567`, or an empty string. */
  value?: string
  defaultValue?: string
  /** ISO region code such as `UA`, selected while there is no number. */
  defaultCountry?: string
  /** ISO region codes to offer. Every country by default. */
  countries?: readonly string[]
  /** Language of the country names and their order. */
  locale?: string
  /** Extra check for a number of the right length. Returns the message to show, or nothing when it is valid. */
  validate?: (value: string, country: string) => string | undefined
  labels?: Partial<PhoneFieldLabels>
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
  i18n?: I18nContextValue
}

export interface PhoneFieldCountry {
  code: string
  name: string
  /** With a plus sign. */
  callingCode: string
}

export interface PhoneFieldEntry extends PhoneFieldCountry {
  id: string
  active: boolean
  selected: boolean
}

/** Everything an adapter renders. DOM properties are applied by `syncPhoneField`. */
export interface PhoneFieldView {
  /** Content of the number field. */
  text: string
  /** Submitted international value. It can be incomplete while `error` or native validity says so. */
  value: string
  country: PhoneFieldCountry | undefined
  /** Visible text of the country button, such as `UA +380`. */
  countryText: string
  /** Accessible name of the country button. */
  countryLabel: string
  open: boolean
  query: string
  /** Matching countries. Empty while the list is closed. */
  entries: PhoneFieldEntry[]
  activeId: string | undefined
  labels: PhoneFieldLabels
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  inputLabel: string | undefined
  describedBy: string | undefined
  error: string
  /** Message for `setCustomValidity`. Empty when the field is valid or validation is ARIA-only. */
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  /** Polite announcement: search results, or a country recognized from the number. */
  status: string
}

const defaultLabels: PhoneFieldLabels = {
  field: 'Phone number',
  country: 'Country',
  noCountry: 'not selected',
  search: 'Search countries',
  empty: 'No countries found.',
  results: count => `${count} ${count === 1 ? 'country' : 'countries'} available.`,
  required: 'Enter a phone number.',
  countryRequired: 'Choose a country.',
  unknownCountry: 'Start with a country code, such as +380.',
  unavailable: 'Numbers from this country are not accepted. Choose another country.',
  tooShort: 'This number is too short. Add the missing digits.',
  tooLong: 'This number is too long. Remove the extra digits.',
}

const defaultLocale = 'en'
/** Everyday names that are neither an ISO code nor the start of the full name. */
const aliases: Readonly<Record<string, string>> = { GB: 'uk', US: 'usa' }

interface CountryName {
  name: string
  search: string[]
}
const namesByLocale = new Map<string, Map<string, CountryName>>()

/** Names come from the browser. English also finds a country, whatever the language of the list. */
function countryNames(locale: string): Map<string, CountryName> {
  let names = namesByLocale.get(locale)
  if (names) return names
  const local = new Intl.DisplayNames([locale, defaultLocale], { type: 'region' })
  const english = new Intl.DisplayNames([defaultLocale], { type: 'region' })
  const collator = new Intl.Collator([locale, defaultLocale])
  names = new Map(phoneCountryCodes()
    .map((code): [string, CountryName] => {
      const name = local.of(code) ?? code
      return [code, { name, search: [foldSearchText(name, locale), foldSearchText(english.of(code) ?? code)] }]
    })
    .sort(([, a], [, b]) => collator.compare(a.name, b.name)))
  namesByLocale.set(locale, names)
  return names
}

/** Drops what follows the number in copied text, such as `ext. 12`. */
const withoutExtension = (text: string) => text.replace(/(\d)[\s,.]*(?:[;#x]|ext|доб).*$/isu, '$1')

/** Best matches first, then the order of the list. */
function searchCountries(codes: readonly string[], query: string, locale: string): string[] {
  const raw = query.trim()
  const text = foldSearchText(raw, locale)
  if (!text) return [...codes]
  const names = countryNames(locale)
  const isCallingCode = /^\+?[\d\s]*$/.test(text)
  const digits = isCallingCode ? phoneDigits(text).replace('+', '') : ''
  const run = (folded: string) => {
    const words = folded.split(/\s+/)
    const rank = (code: string): number => {
      if (isCallingCode) {
        const callingCode = phoneCallingCode(code)!
        if (!callingCode.startsWith(digits)) return -1
        return callingCode === digits ? isMainPhoneCountry(code) ? 0 : 1 : 2
      }
      if (code.toLowerCase() === folded || aliases[code] === folded) return 0
      const matching = names.get(code)!.search.filter(name => words.every(word => name.includes(word)))
      if (!matching.length) return -1
      if (matching.some(name => name.startsWith(folded))) return 1
      return matching.some(name => words.every(word => name.split(/[^\p{L}\p{N}]+/u).some(part => part.startsWith(word)))) ? 2 : 3
    }
    return codes.map(code => ({ code, rank: rank(code) }))
      .filter(match => match.rank >= 0)
      .sort((a, b) => a.rank - b.rank)
      .map(match => match.code)
  }
  const direct = run(text)
  if (direct.length || isCallingCode) return direct
  const alternate = alternateSearchText(raw, locale)
  return alternate ? run(alternate) : direct
}

export interface PhoneFieldEdit {
  text: string
  /** Cursor position in `text`. */
  caret: number
  /** `InputEvent.inputType`. Autofill and older browsers send none. */
  inputType?: string
  data?: string | null
}

/** Country, typed digits, country search, and validation shared by every adapter. */
export class PhoneFieldState {
  /** True while the owning form has `novalidate`. */
  noValidate = false
  open = false
  /** The highlighted country should be scrolled into view after the next render. */
  revealActive = false
  private options: PhoneFieldOptions
  private allowedCountries: ReadonlySet<string> | undefined
  private query = ''
  private activeCode: string | undefined
  /** Digits as typed, with a leading `+` for an international number and any trunk prefix. */
  private entry = ''
  private chosen: string | undefined
  private countryTouched = false
  /** Values a controlled owner has been asked for and has not answered yet. */
  private requested: string[] = []
  private touched = false
  private countryStatus = ''
  /** The number of countries found changes with every typed letter. */
  readonly live = new LiveStatus()

  constructor(private readonly id: string, options: PhoneFieldOptions = {}) {
    this.options = options
    this.allowedCountries = options.countries ? new Set(options.countries) : undefined
    this.chosen = this.initialCountry
    this.adopt(options.value ?? options.defaultValue ?? '')
  }

  /** International value, or an empty string while no country or number is known. */
  get value(): string { return this.number?.value ?? '' }
  /** The chosen country, or the one the typed international number belongs to. */
  get country(): string | undefined {
    const country = this.entry.startsWith('+') ? this.number?.country : undefined
    return country && this.allows(country) ? country : this.chosen
  }

  private get number(): PhoneNumber | undefined { return readPhoneEntry(this.entry, this.chosen) }
  private get locale() { return this.options.locale || this.options.i18n?.locale || defaultLocale }
  private get locked() { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): PhoneFieldLabels {
    const { i18n, labels } = this.options
    if (!i18n) return { ...defaultLabels, ...labels }
    return {
      field: labels?.field ?? i18n.t('phoneField.field', defaultLabels.field),
      country: labels?.country ?? i18n.t('phoneField.country', defaultLabels.country),
      noCountry: labels?.noCountry ?? i18n.t('phoneField.noCountry', defaultLabels.noCountry),
      search: labels?.search ?? i18n.t('phoneField.search', defaultLabels.search),
      empty: labels?.empty ?? i18n.t('phoneField.empty', defaultLabels.empty),
      results: labels?.results ?? (count => i18n.t('phoneField.results', { one: '{count} country available.', other: '{count} countries available.' }, { count })),
      required: labels?.required ?? i18n.t('phoneField.required', defaultLabels.required),
      countryRequired: labels?.countryRequired ?? i18n.t('phoneField.countryRequired', defaultLabels.countryRequired),
      unknownCountry: labels?.unknownCountry ?? i18n.t('phoneField.unknownCountry', defaultLabels.unknownCountry),
      unavailable: labels?.unavailable ?? i18n.t('phoneField.unavailable', defaultLabels.unavailable),
      tooShort: labels?.tooShort ?? i18n.t('phoneField.tooShort', defaultLabels.tooShort),
      tooLong: labels?.tooLong ?? i18n.t('phoneField.tooLong', defaultLabels.tooLong),
    }
  }
  private get initialCountry(): string | undefined {
    const { defaultCountry, countries } = this.options
    const country = countries?.length === 1 ? countries[0] : defaultCountry
    return country && this.allows(country) ? country : undefined
  }
  private allows(country: string) {
    return phoneCallingCode(country) !== undefined && (this.allowedCountries?.has(country) ?? true)
  }

  sync(options: PhoneFieldOptions): void {
    const previous = this.options
    this.options = options
    this.allowedCountries = options.countries ? new Set(options.countries) : undefined
    if (options.defaultCountry !== previous.defaultCountry && !this.entry && !this.countryTouched) this.chosen = this.initialCountry
    if (options.value !== undefined && options.value !== previous.value) {
      const answered = this.requested.indexOf(options.value)
      // An owner accepting typed digits, even late, must not rewrite the text under the cursor.
      if (answered >= 0) this.requested.splice(0, answered + 1)
      else if (this.canonical(options.value) !== this.value) this.adopt(options.value)
    }
    if (this.locked && this.open) this.close()
  }

  /** Replaces the uncontrolled value from code. */
  setValue(value: string): void { this.adopt(value) }

  /** Records an edit of the number field. Returns the new cursor position in `view.text`. */
  input({ text, caret, inputType, data }: PhoneFieldEdit): number {
    if (this.locked) return caret
    const wholeText = inputType === undefined || inputType === '' || /^insertFrom|^insertReplacement/.test(inputType) || (data?.length ?? 0) > 1
    if (wholeText) {
      text = withoutExtension(text)
      if (this.replace(text, caret)) return this.text.length
    }
    let entry = phoneDigits(text)
    let before = phoneDigits(text.slice(0, caret)).length
    if (entry === this.entry) {
      // Only a space was removed. Take the digit next to it, or the key would seem to do nothing.
      const index = inputType === 'deleteContentBackward' ? before - 1 : inputType === 'deleteContentForward' ? before : -1
      if (index >= 0 && index < entry.length) {
        entry = entry.slice(0, index) + entry.slice(index + 1)
        before = index
      }
    }
    this.countryStatus = ''
    this.entry = entry
    return this.position(before)
  }

  /** Finishes an edit: the calling code moves to the country button and a trunk prefix disappears. */
  commit(): void {
    const { value } = this.options
    if (value !== undefined && this.canonical(value) !== this.value) this.adopt(value)
    else this.settle()
    this.requested = []
  }

  /** Remembers a value that a controlled owner was asked for. */
  request(value: string): void {
    if (this.options.value !== undefined) this.requested.push(value)
  }

  /** Announces a country that the number changed without the picker. */
  announceCountry(): void {
    const country = this.describe(this.country)
    this.countryStatus = country ? `${this.labels.country}: ${country.name}, ${country.callingCode}` : ''
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.countryTouched = this.touched = false
    this.countryStatus = ''
    this.requested = []
    this.chosen = this.initialCountry
    this.adopt(this.options.value ?? this.options.defaultValue ?? '')
    this.close()
  }

  /* ── Country list ─────────────────────────── */

  show(): boolean {
    if (this.locked || this.open) return false
    this.open = this.revealActive = true
    this.query = ''
    this.activeCode = this.country
    return true
  }

  close(): void {
    this.open = false
    this.query = ''
    this.activeCode = undefined
  }

  search(query: string): void {
    this.query = query
    this.activeCode = undefined
    this.revealActive = true
  }

  highlight(code: string): void { this.activeCode = code }

  /** Moves the highlight. One step wraps around the ends of the list; longer jumps stop there. */
  move(step: number): void {
    const codes = this.matches
    if (!codes.length) return
    const last = codes.length - 1
    const currentIndex = this.activeCode ? codes.indexOf(this.activeCode) : -1
    const index = currentIndex >= 0 ? currentIndex : 0
    const next = Math.abs(step) === 1 ? (index + step + codes.length) % codes.length : Math.min(last, Math.max(0, index + step))
    this.activeCode = codes[next]
    this.revealActive = true
  }

  /** Chooses a country, the highlighted one by default, and keeps the national number. */
  select(code = this.active(this.matches)): boolean {
    if (this.locked || !code || !this.allows(code)) return false
    const number = this.number
    if (number) this.entry = number.nationalNumber
    this.chosen = code
    this.countryTouched = true
    this.countryStatus = ''
    this.close()
    return true
  }

  private get matches(): string[] {
    const names = countryNames(this.locale)
    const allowed: string[] = []
    for (const code of names.keys()) if (this.allows(code)) allowed.push(code)
    return searchCountries(allowed, this.query, this.locale)
  }
  private active(codes: readonly string[]) {
    if (!codes.length) return undefined
    const active = this.activeCode
    if (!active) return codes[0]
    if (!this.query.trim()) return this.allows(active) ? active : codes[0]
    return codes.includes(active) ? active : codes[0]
  }

  /* ── Rendering ────────────────────────────── */

  get view(): PhoneFieldView {
    const { errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required } = this.options
    const labels = this.labels
    const country = this.describe(this.country)
    const codes = this.open ? this.matches : []
    const active = this.active(codes)
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const numberError = this.numberError(labels)
    const missing = required && !this.locked && !this.entry
    const error = errorMessage || (this.touched ? numberError || (missing ? labels.required : '') : '')
    const named = ariaLabelledby || (label && !ariaLabel)
    const name = named ? undefined : ariaLabel || labels.field
    const optionId = (code: string) => `${this.id}-country-${code}`
    return {
      text: this.text,
      value: this.value,
      country,
      countryText: country ? `${country.code} ${country.callingCode}` : '+',
      countryLabel: `${labels.country}: ${country ? `${country.name}, ${country.code} ${country.callingCode}` : labels.noCountry}`,
      open: this.open,
      query: this.query,
      entries: codes.map(code => ({
        ...this.describe(code)!, id: optionId(code), active: code === active, selected: code === country?.code,
      })),
      activeId: active && optionId(active),
      labels,
      groupLabel: name,
      groupLabelledby: ariaLabelledby || (named ? `${this.id}-label` : undefined),
      inputLabel: name,
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      customValidity: behavior === 'native' ? numberError : '',
      behavior,
      locked: this.locked,
      status: this.live.text(this.status),
    }
  }

  /** The newest announcement, which `view.status` may still hold back. */
  get status(): string {
    if (!this.open) return this.countryStatus
    const { length } = this.matches
    return length ? this.labels.results(length) : this.labels.empty
  }

  private get text() { return formatPhoneEntry(this.entry, this.chosen) }

  private describe(code: string | undefined): PhoneFieldCountry | undefined {
    if (!code) return
    return { code, name: countryNames(this.locale).get(code)!.name, callingCode: `+${phoneCallingCode(code)}` }
  }

  private numberError(labels: PhoneFieldLabels): string {
    if (this.locked || !this.entry) return ''
    const number = this.number
    if (!number) return this.entry.startsWith('+') ? labels.unknownCountry : labels.countryRequired
    if (!this.allows(number.country)) return labels.unavailable
    if (number.length !== 'ok') return number.length === 'short' ? labels.tooShort : labels.tooLong
    return this.options.validate?.(number.value, number.country) ?? ''
  }

  /** Takes a pasted or autofilled number as a whole. Returns false for a fragment that belongs inside the text. */
  private replace(text: string, caret: number): boolean {
    const plus = Math.max(text.lastIndexOf('+'), text.lastIndexOf('＋'))
    const plusIsNew = plus >= 0 && (!this.entry.startsWith('+') || phoneDigits(text.slice(0, plus)) !== '')
    // A full number pasted next to existing digits replaces them.
    let entry = phoneDigits(plusIsNew ? text.slice(plus, caret > plus ? caret : undefined) : text)
    if (!entry.startsWith('+')) {
      // Some sources drop the plus sign: 380671234567.
      const national = readPhoneEntry(entry, this.chosen)
      const international = readPhoneEntry(`+${entry}`, this.chosen)
      if ((!national || national.length === 'long') && international?.length === 'ok') entry = `+${entry}`
    }
    if (!entry.startsWith('+') || !readPhoneEntry(entry, this.chosen)?.nationalNumber) return false
    this.countryStatus = ''
    this.entry = entry
    this.settle()
    return true
  }

  private settle() {
    const number = this.number
    if (!number?.nationalNumber || !this.allows(number.country)) return
    this.chosen = number.country
    this.entry = number.nationalNumber
  }

  private adopt(value: string) {
    this.requested = []
    this.entry = phoneDigits(value)
    this.settle()
  }

  private canonical(value: string) { return readPhoneEntry(phoneDigits(value), this.chosen)?.value ?? '' }

  /** Position in the formatted text after `count` digits. */
  private position(count: number): number {
    const text = this.text
    let index = 0
    for (let seen = 0; seen < count && index < text.length; index++) if (text[index] !== ' ') seen++
    return index
  }
}

const part = <T extends HTMLElement = HTMLElement>(root: HTMLElement, name: string) => root.querySelector<T>(`.phone-field-${name}`)

/** Applies live control values, validity, and the list's visibility after a render. */
export function syncPhoneField(root: HTMLElement, state: PhoneFieldState): void {
  const { view } = state
  const set = (name: string, value: string) => {
    const input = part<HTMLInputElement>(root, name)
    if (input && input.value !== value) input.value = value
    return input
  }
  set('value', view.value)
  set('search', view.query)
  set('input', view.text)?.setCustomValidity(view.customValidity)
  syncPopup(root, view.open)
  if (!state.revealActive || !view.open || !view.activeId) return
  const active = root.ownerDocument.getElementById(view.activeId)
  // Not rendered yet: the next call reveals it.
  if (!active) return
  state.revealActive = false
  active.scrollIntoView?.({ block: 'nearest' })
}

function syncPopup(root: HTMLElement, open: boolean) {
  const popup = part(root, 'popup')
  if (!popup?.isConnected || !popup.showPopover) return
  if (popup.matches(':popover-open') === open) return
  if (open) popup.showPopover()
  else popup.hidePopover()
}

export interface PhoneFieldBinding {
  /** Reports a requested value. Native form values are already up to date. */
  onValueChange(value: string): void
  onCountryChange(country: string | undefined): void
  /** Renders `state.view` again. */
  render(): void
}

/** Connects the native controls rendered inside `root` to the shared state. Returns the cleanup. */
export function connectPhoneField(root: HTMLElement, state: PhoneFieldState, binding: PhoneFieldBinding): () => void {
  const events = new AbortController()
  const { signal } = events
  const resets = new Set<ReturnType<typeof setTimeout>>()
  const input = () => part<HTMLInputElement>(root, 'input')!
  const button = () => part<HTMLButtonElement>(root, 'country')!
  const isInput = (target: EventTarget | null): target is HTMLInputElement => target === input()
  const isSearch = (target: EventTarget | null): target is HTMLInputElement => target === part(root, 'search')

  const render = () => {
    state.live.say(state.status)
    binding.render()
  }
  const refresh = () => {
    syncPhoneField(root, state)
    render()
  }
  state.live.release = refresh
  /** Runs a user edit, then reports what it changed. */
  const change = (edit: () => void, { announce = true } = {}) => {
    const { value, country } = state
    edit()
    const countryChanged = state.country !== country
    const valueChanged = state.value !== value
    if (countryChanged && announce) state.announceCountry()
    if (valueChanged) state.request(state.value)
    syncPhoneField(root, state)
    if (countryChanged) binding.onCountryChange(state.country)
    if (valueChanged) binding.onValueChange(state.value)
    render()
  }
  const readInput = (event: Event) => {
    const field = input()
    const { inputType, data } = event as InputEvent
    let caret = 0
    change(() => {
      caret = state.input({ text: field.value, caret: field.selectionStart ?? field.value.length, inputType, data })
      // Before the owner hears about the edit, so its own render finds the final text and cursor.
      field.value = state.view.text
      field.setSelectionRange(caret, caret)
    })
  }
  /** Tidies the text. A value that a controlled owner rejected goes back without another report. */
  const finish = () => {
    const { country } = state
    state.commit()
    refresh()
    if (state.country !== country) binding.onCountryChange(state.country)
  }
  const close = (focus?: HTMLElement) => {
    state.close()
    syncPopup(root, false)
    focus?.focus()
    refresh()
  }
  const select = (code?: string) => {
    let selected = false
    change(() => { selected = state.select(code) }, { announce: false })
    if (!selected) return
    const field = input()
    field.focus()
    field.setSelectionRange(field.value.length, field.value.length)
  }
  const toggle = () => {
    if (state.open) return close()
    if (!state.show()) return
    syncPopup(root, true)
    // Inside the click, so that a phone opens its keyboard.
    part(root, 'search')?.focus()
    refresh()
  }

  const control = part(root, 'control')
  const popup = part(root, 'popup')
  const anchor = `--um-${input().id.replace(/[^\w-]/g, '-')}`
  control?.style.setProperty('anchor-name', anchor)
  popup?.style.setProperty('position-anchor', anchor)

  root.addEventListener('input', event => {
    if (isSearch(event.target)) {
      state.search(event.target.value)
      refresh()
    } else if (isInput(event.target) && !(event as InputEvent).isComposing) readInput(event)
  }, { signal })
  root.addEventListener('compositionend', event => {
    if (isInput(event.target)) change(() => { state.input({ text: input().value, caret: input().value.length, inputType: 'insertText' }) })
  }, { signal })
  root.addEventListener('change', event => {
    if (!isInput(event.target)) return
    state.showValidation()
    finish()
  }, { signal })
  root.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    if (button().contains(event.target)) toggle()
    const option = event.target.closest<HTMLElement>('.phone-field-option')
    if (option?.dataset.country && root.contains(option)) select(option.dataset.country)
  }, { signal })
  // Pressing an option or its list must not take focus, and the keyboard, from the search field.
  root.addEventListener('mousedown', event => {
    if (event.target instanceof Element && event.target.closest('.phone-field-option, .phone-field-empty')) event.preventDefault()
  }, { signal })
  root.addEventListener('pointermove', event => {
    const option = event.pointerType === 'mouse' && event.target instanceof Element
      ? event.target.closest<HTMLElement>('.phone-field-option') : null
    if (!option?.dataset.country || option.dataset.active === 'true') return
    state.highlight(option.dataset.country)
    refresh()
  }, { signal })
  root.addEventListener('keydown', event => {
    // Safari reports the Enter that commits an IME composition only through keyCode 229.
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return
    if (event.target === button() && !state.open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      toggle()
      return
    }
    if (isInput(event.target) && event.key === 'Enter') {
      // The form may submit before the field reports its change.
      finish()
      return
    }
    if (!state.open) return
    if (event.key === 'Escape') {
      event.preventDefault()
      close(button())
      return
    }
    if (!isSearch(event.target) || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey && event.key !== 'Tab') return
    if (event.key === 'Tab') {
      // From the button, the browser moves on to the number field.
      close(button())
      return
    }
    // The key that pressed the country button may still be held down.
    if (event.key === 'Enter') {
      if (!event.repeat) select()
    } else {
      const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10 }[event.key]
      if (step === undefined) return
      state.move(step)
      refresh()
    }
    event.preventDefault()
  }, { signal })
  root.addEventListener('focusout', event => {
    if (event.relatedTarget instanceof Node && part(root, 'popup')?.contains(event.relatedTarget)) return
    queueMicrotask(() => {
      if (signal.aborted) return
      const active = root.ownerDocument.activeElement
      // Switching windows keeps the same active element.
      if (state.open && active !== button() && !part(root, 'popup')?.contains(active)) close()
      if (root.contains(active)) return
      state.showValidation()
      finish()
    })
  }, { signal })
  // `invalid` does not bubble. The browser still focuses the field and shows its own message.
  root.addEventListener('invalid', () => {
    state.showValidation()
    refresh()
  }, { capture: true, signal })
  const stopObserving = observeInteractOutside(() => [part(root, 'popup'), button()], () => { if (state.open) close() })
  signal.addEventListener('abort', stopObserving, { once: true })

  const form = root.closest('form')
  if (form) {
    form.addEventListener('submit', () => {
      // A form without native validation submits without an `invalid` event.
      state.showValidation()
      refresh()
    }, { signal })
    form.addEventListener('reset', event => {
      // Wait for later listeners, which may cancel, and for the browser's own reset.
      const task = setTimeout(() => {
        resets.delete(task)
        if (event.defaultPrevented) return
        state.reset()
        refresh()
      }, 0)
      resets.add(task)
    }, { signal })
    const readNoValidate = () => {
      if (state.noValidate === form.noValidate) return
      state.noValidate = form.noValidate
      refresh()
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
    state.live.clear()
    if (state.open) state.close()
  }
}
