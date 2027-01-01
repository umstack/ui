import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { pageLocale } from './i18n/labels.js'
import { observeInteractOutside } from './interact-outside.js'
import { alternateSearchText, foldSearchText } from './search-text.js'
import type { ValidationBehavior } from './types.js'
import { createUkrainianCollator } from './ukrainian-sort.js'

/** One selectable item inside a searchable domain picker. */
export interface CatalogPickerItem {
  value: string
  label: string
  /** Leading visual badge such as a flag emoji or currency symbol. */
  badge?: string
  /** Secondary subtitle such as a native language name or timezone region. */
  secondary?: string
  /** Trailing short text such as an ISO code or current local time. */
  trailing?: string
  /** Optional language tag for the secondary text (e.g. native autonym). */
  secondaryLang?: string
  /** Direction override for values like ISO codes or UTC offsets. */
  trailingDir?: 'ltr' | 'rtl' | 'auto'
  /** Additional folded search terms (aliases, English name, calling/ISO code). */
  keywords?: readonly string[]
  disabled?: boolean
}

export interface CatalogPickerEntry extends CatalogPickerItem {
  id: string
  active: boolean
  selected: boolean
}

/** Every string the picker adds. Override entries to localize the control. */
export interface CatalogPickerLabels {
  /** Fallback accessible name when no `label` or `ariaLabel` is supplied. */
  field: string
  placeholder: string
  search: string
  clear: string
  empty: string
  /** Announced by screen readers after filtering. */
  results: (count: number) => string
  required: string
}

export interface CatalogPickerOptions {
  value?: string
  defaultValue?: string
  locale?: string
  clearable?: boolean
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  label?: string
  placeholder?: string
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  description?: string
  errorMessage?: string
  validationBehavior?: ValidationBehavior
  labels?: Partial<CatalogPickerLabels>
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
}

export interface CatalogPickerView {
  value: string
  /** The chosen item, also when the list does not offer it. A value that nobody knows is shown as it is. */
  selected: CatalogPickerItem | undefined
  displayText: string
  empty: boolean
  open: boolean
  query: string
  entries: CatalogPickerEntry[]
  activeId: string | undefined
  labels: CatalogPickerLabels
  /** Name of the popup and its list. */
  name: string
  triggerLabel: string | undefined
  triggerLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  customValidity: string
  behavior: ValidationBehavior
  /** Whether the browser itself has to require a value. */
  required: boolean
  locked: boolean
  showClear: boolean
  status: string
}

export interface CatalogPickerConfig<TOptions extends CatalogPickerOptions = CatalogPickerOptions> {
  /** Class of the root element, next to the shared `catalog-picker`. */
  prefix: string
  /** The English texts. */
  defaultLabels: CatalogPickerLabels
  /** The texts in the language of the page. Without it, the picker uses `defaultLabels`. */
  localizedLabels?: (labels?: Partial<CatalogPickerLabels>, i18n?: I18nContextValue) => CatalogPickerLabels
  /** All choices. Called when the list opens, not for a closed picker. */
  resolveItems: (options: TOptions) => readonly CatalogPickerItem[]
  /** One value, even if the list does not offer it. Return `undefined` for a value that has no name. */
  describe: (value: string, options: TOptions) => CatalogPickerItem | undefined
  /** Options that change the list. The other ones do not build it again. */
  listOptions: readonly (keyof TOptions & string)[]
  /** Writes a known value in its standard form and leaves an unknown one as it is. */
  normalizeValue?: (value: string) => string
  /** Text that depends on the current minute. It replaces `trailing`, and only it changes when time goes on. */
  liveText?: (item: CatalogPickerItem, options: TOptions, now: number) => string | undefined
}

/** Reuses a slow-to-create formatter. The number is limited: on a server, stored values and locales can be anything. */
export function cachedFormat<T>(cache: Map<string, T>, key: string, create: () => T): T {
  let value = cache.get(key)
  if (value === undefined) {
    if (cache.size >= 1000) cache.clear()
    cache.set(key, value = create())
  }
  return value
}

const nameFormats = new Map<string, Intl.DisplayNames>()

/** Localized name of a code from the browser's own data, or `undefined` when it has none. */
export function catalogName(type: 'region' | 'language' | 'currency', code: string, locale: string): string | undefined {
  const format = cachedFormat(nameFormats, `${type}|${locale}`, () => new Intl.DisplayNames([locale, 'en'], { type, fallback: 'none' }))
  try {
    return format.of(code)
  } catch {
    // The code does not have the right form.
    return undefined
  }
}

const collators = new Map<string, (a: string, b: string) => number>()

/** Alphabetical order of a language. */
export function catalogOrder(locale: string): (a: string, b: string) => number {
  return cachedFormat(collators, locale, () => /^uk\b/i.test(locale) ? createUkrainianCollator() : new Intl.Collator([locale, 'en']).compare)
}

interface FoldedItem {
  names: string[]
  exact: string[]
  all: string
}

const foldedItems = new WeakMap<CatalogPickerItem, FoldedItem>()

function foldItem(item: CatalogPickerItem, locale: string): FoldedItem {
  let folded = foldedItems.get(item)
  if (!folded) {
    const fold = (text: string) => foldSearchText(text, locale)
    const names = [item.label, item.secondary ?? '', item.value].map(fold)
    const exact = [item.value, ...(item.keywords ?? [])].map(fold)
    foldedItems.set(item, folded = { names, exact, all: [...names, ...exact].join(' ') })
  }
  return folded
}

/**
 * Finds items by value, name and keywords, and puts exact matches first. When nothing matches, tries the query as
 * typed on the other keyboard layout: "erhf" finds "Україна".
 */
export function filterCatalogItems(items: readonly CatalogPickerItem[], query: string, locale = 'en'): CatalogPickerItem[] {
  const find = (text: string): CatalogPickerItem[] => {
    const words = text.split(/\s+/)
    const ranks: CatalogPickerItem[][] = [[], [], [], []]
    for (const item of items) {
      const { names, exact, all } = foldItem(item, locale)
      if (exact.includes(text)) ranks[0]!.push(item)
      else if (names.some(name => name.startsWith(text))) ranks[1]!.push(item)
      else if (exact.some(keyword => keyword.startsWith(text))) ranks[2]!.push(item)
      else if (words.every(word => all.includes(word))) ranks[3]!.push(item)
    }
    return ranks.flat()
  }
  const typed = query.trim().replaceAll('\u2212', '-')
  if (!typed) return [...items]
  const matches = find(foldSearchText(typed, locale))
  const alternate = matches.length ? undefined : alternateSearchText(typed, locale)
  return alternate === undefined ? matches : find(alternate)
}

/** Pins preferred values at the top of a list without duplicating them. */
export function orderPreferredItems<T extends { value: string }>(
  items: readonly T[],
  preferred?: readonly string[],
  normalize: (value: string) => string = value => value,
): T[] {
  if (!preferred?.length) return [...items]
  const byValue = new Map(items.map(item => [normalize(item.value), item]))
  const pinned: T[] = []
  const seen = new Set<string>()
  for (const raw of preferred) {
    const key = normalize(raw)
    if (seen.has(key)) continue
    const match = byValue.get(key)
    if (match) {
      pinned.push(match)
      seen.add(key)
    }
  }
  if (!pinned.length) return [...items]
  for (const item of items) {
    const key = normalize(item.value)
    if (!seen.has(key)) pinned.push(item)
  }
  return pinned
}

/** Shared state machine for searchable single-value domain pickers. */
export class CatalogPickerState<TOptions extends CatalogPickerOptions = CatalogPickerOptions> {
  noValidate = false
  revealActive = false
  private readonly id: string
  readonly config: CatalogPickerConfig<TOptions>
  private options: TOptions
  private internalValue: string
  private openState = false
  private queryState = ''
  private activeValue: string | undefined
  private touched = false
  private status = ''
  private listKey = ''
  private list: readonly CatalogPickerItem[] = []
  /** Set in the browser only, so that the server and the first client render show the same. */
  private clock: number | undefined

  constructor(id: string, config: CatalogPickerConfig<TOptions>, options: TOptions) {
    this.id = id
    this.config = config
    this.options = this.localized(options)
    this.internalValue = options.defaultValue ?? ''
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get locale(): string { return this.options.locale ?? 'en' }
  private get labels(): CatalogPickerLabels {
    const { labels, i18n } = this.options
    return this.config.localizedLabels ? this.config.localizedLabels(labels, i18n) : { ...this.config.defaultLabels, ...labels }
  }

  /** Names follow the language of the page, like the texts. */
  private localized(options: TOptions): TOptions {
    return { ...options, locale: pageLocale(options.locale, options.i18n) }
  }

  get open(): boolean { return this.openState }

  /** All choices in their unfiltered order. */
  get items(): readonly CatalogPickerItem[] {
    const key = JSON.stringify(this.config.listOptions.map(name => this.options[name] ?? null))
    if (key !== this.listKey) {
      this.listKey = key
      this.list = this.config.resolveItems(this.options)
    }
    return this.list
  }

  get value(): string {
    const raw = this.options.value ?? this.internalValue
    return raw && this.config.normalizeValue ? this.config.normalizeValue(raw) : raw
  }

  /** Replaces the value without a request to the owner. Has no effect on a controlled `value`. */
  setValue(value: string): void {
    this.internalValue = value
  }

  /** Tells the picker the current time. Returns whether anything that it shows depends on it. */
  tick(now: number): boolean {
    this.clock = now
    return !!this.config.liveText && (this.openState || !!this.value)
  }

  sync(options: TOptions): void {
    this.options = this.localized(options)
    if (this.locked && this.openState) this.close()
  }

  show(): boolean {
    if (this.locked) return false
    this.openState = true
    this.queryState = ''
    // Its order may depend on the time of day.
    if (this.config.liveText) this.listKey = ''
    this.activeValue = this.value
    this.revealActive = true
    this.status = ''
    return true
  }

  close(): void {
    if (!this.openState) return
    this.openState = false
    this.queryState = ''
    this.activeValue = undefined
    this.revealActive = false
  }

  search(query: string): void {
    this.queryState = query
    const matches = this.filteredItems()
    // Enter takes the best match. Without a query, the chosen item is the place to start from.
    this.activeValue = query.trim() ? this.firstEnabled(matches)?.value : this.value
    this.revealActive = true
    this.status = matches.length ? this.labels.results(matches.length) : this.labels.empty
  }

  highlight(value: string): void {
    const match = this.filteredItems().find(item => item.value === value && !item.disabled)
    if (match) this.activeValue = match.value
  }

  move(step: number): void {
    const matches = this.filteredItems().filter(item => !item.disabled)
    if (!matches.length) {
      this.activeValue = undefined
      return
    }
    const index = matches.findIndex(item => item.value === this.activeValue)
    let next: number
    if (step === Number.NEGATIVE_INFINITY) next = 0
    else if (step === Number.POSITIVE_INFINITY) next = matches.length - 1
    else if (index < 0) next = step > 0 ? 0 : matches.length - 1
    else next = Math.max(0, Math.min(matches.length - 1, index + step))
    this.activeValue = matches[next]!.value
    this.revealActive = true
  }

  /** Selects the active option or a specific value. Returns the requested value if changed, or `undefined`. */
  select(value?: string): { changed: boolean; nextValue: string } {
    if (this.locked) return { changed: false, nextValue: this.value }
    const target = value ?? this.activeValue
    if (!target) return { changed: false, nextValue: this.value }
    const item = this.items.find(entry => entry.value === target && !entry.disabled)
    if (!item) return { changed: false, nextValue: this.value }
    const previous = this.value
    if (this.options.value === undefined) this.internalValue = item.value
    this.touched = true
    this.close()
    this.status = item.label
    return { changed: previous !== item.value, nextValue: item.value }
  }

  clear(): { changed: boolean; nextValue: string } {
    if (this.locked || !this.value) return { changed: false, nextValue: this.value }
    if (this.options.value === undefined) this.internalValue = ''
    this.touched = true
    this.status = ''
    return { changed: true, nextValue: '' }
  }

  reset(): void {
    this.internalValue = this.options.defaultValue ?? ''
    this.touched = false
    this.status = ''
    this.close()
  }

  showValidation(): void {
    this.touched = true
  }

  private firstEnabled(items: readonly CatalogPickerItem[]): CatalogPickerItem | undefined {
    return items.find(item => !item.disabled)
  }

  private filteredItems(): CatalogPickerItem[] {
    if (!this.openState) return []
    return filterCatalogItems(this.items, this.queryState, this.locale)
  }

  private live(item: CatalogPickerItem): CatalogPickerItem {
    const { liveText } = this.config
    return liveText && this.clock !== undefined ? { ...item, trailing: liveText(item, this.options, this.clock) } : item
  }

  get view(): CatalogPickerView {
    const { labels, value, options } = this
    const known = value ? this.config.describe(value, options) ?? { value, label: value } : undefined
    const selected = known && this.live(known)
    const filtered = this.filteredItems()
    const active = this.activeValue && filtered.some(item => item.value === this.activeValue && !item.disabled)
      ? this.activeValue
      : this.firstEnabled(filtered)?.value

    const entries: CatalogPickerEntry[] = filtered.map(item => ({
      ...this.live(item),
      // Made from the value, so that a screen reader hears of a new active option after the list was filtered.
      id: `${this.id}-opt-${item.value.replace(/[^\w-]/g, '_')}`,
      active: item.value === active,
      selected: item.value === value,
    }))
    const activeEntry = entries.find(entry => entry.active)

    const behavior: ValidationBehavior = options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    // As with native controls, a field that nobody can edit is not checked.
    const required = !!options.required && !this.locked
    const validationError = required && !value ? labels.required : ''
    const externalError = options.errorMessage ?? ''
    const error = externalError || (this.touched ? validationError : '')
    const customValidity = behavior === 'native' ? (externalError || validationError) : ''

    const labelId = this.options.label ? `${this.id}-label` : undefined
    const triggerLabelledby = mergeAriaIds(this.options.ariaLabelledby, labelId)
    const triggerLabel = triggerLabelledby ? undefined : (this.options.ariaLabel ?? labels.field)
    const describedBy = mergeAriaIds(
      this.options.ariaDescribedby,
      this.options.description ? `${this.id}-description` : undefined,
      error ? `${this.id}-error` : undefined,
    )

    return {
      value,
      selected,
      displayText: selected ? selected.label : options.placeholder ?? labels.placeholder,
      empty: !selected,
      open: this.openState,
      query: this.queryState,
      entries,
      activeId: activeEntry?.id,
      labels,
      name: options.label ?? options.ariaLabel ?? labels.field,
      triggerLabel,
      triggerLabelledby,
      describedBy,
      error,
      customValidity,
      behavior,
      required: required && behavior === 'native',
      locked: this.locked,
      showClear: !!(this.options.clearable && value && !this.locked),
      status: this.status,
    }
  }
}

export interface CatalogPickerBinding {
  onValueChange(value: string): void
  onOpenChange?(open: boolean): void
  render(): void
}

function queryPart<T extends HTMLElement = HTMLElement>(root: HTMLElement, name: string): T | null {
  return root.querySelector<T>(`.catalog-picker-${name}`)
}

/** Shows or hides a manual popover. */
export function syncPopover(popup: HTMLElement | null, open: boolean): void {
  if (!popup?.isConnected) return
  // The adapter sets it with its next render, but a hidden popup cannot take focus before that.
  popup.hidden = !open
  if (typeof popup.showPopover === 'function') {
    try {
      if (popup.matches(':popover-open') === open) return
      if (open) popup.showPopover()
      else popup.hidePopover()
      return
    } catch {
      // The hidden attribute alone is enough when the popover API is blocked.
    }
  }
}

/** Applies live DOM values, native validity, popover state, and active-item scrolling. */
export function syncCatalogPicker<TOptions extends CatalogPickerOptions>(
  root: HTMLElement,
  state: CatalogPickerState<TOptions>,
): void {
  const { view } = state
  const hiddenInput = queryPart<HTMLInputElement>(root, 'value')
  if (hiddenInput) {
    if (hiddenInput.value !== view.value) hiddenInput.value = view.value
    hiddenInput.setCustomValidity(view.customValidity)
  }
  const searchInput = queryPart<HTMLInputElement>(root, 'search')
  if (searchInput && searchInput.value !== view.query) searchInput.value = view.query

  const popup = queryPart(root, 'popup')
  syncPopover(popup, view.open)

  if (!state.revealActive || !view.open || !view.activeId) return
  const active = root.ownerDocument.getElementById(view.activeId)
  if (!active) return
  state.revealActive = false
  active.scrollIntoView?.({ block: 'nearest' })
}

/** Connects native DOM events inside `root` to `CatalogPickerState`. Returns cleanup. */
export function connectCatalogPicker<TOptions extends CatalogPickerOptions>(
  root: HTMLElement,
  state: CatalogPickerState<TOptions>,
  binding: CatalogPickerBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events
  const trigger = () => queryPart<HTMLButtonElement>(root, 'trigger')
  const clearBtn = () => queryPart<HTMLButtonElement>(root, 'clear')
  const search = () => queryPart<HTMLInputElement>(root, 'search')
  const popup = () => queryPart(root, 'popup')

  const refresh = () => {
    syncCatalogPicker(root, state)
    binding.render()
  }

  const close = (restoreFocus = false) => {
    if (!state.open) return
    state.close()
    syncPopover(popup(), false)
    if (restoreFocus) trigger()?.focus()
    binding.onOpenChange?.(false)
    refresh()
  }

  const open = () => {
    if (state.open || !state.show()) return
    syncPopover(popup(), true)
    binding.onOpenChange?.(true)
    refresh()
    search()?.focus()
  }

  const choose = (value?: string) => {
    const wasOpen = state.open
    const { changed, nextValue } = state.select(value)
    syncCatalogPicker(root, state)
    if (wasOpen && !state.open) binding.onOpenChange?.(false)
    if (changed) binding.onValueChange(nextValue)
    binding.render()
    trigger()?.focus()
  }

  const clearSelection = () => {
    const { changed, nextValue } = state.clear()
    syncCatalogPicker(root, state)
    if (changed) binding.onValueChange(nextValue)
    binding.render()
    trigger()?.focus()
  }

  const control = queryPart(root, 'control')
  const popupEl = popup()
  const triggerEl = trigger()
  if (control && popupEl && triggerEl?.id) {
    const anchor = `--um-${triggerEl.id.replace(/[^\w-]/g, '-')}`
    control.style.setProperty('anchor-name', anchor)
    popupEl.style.setProperty('position-anchor', anchor)
  }

  root.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    if (clearBtn()?.contains(event.target)) {
      event.stopPropagation()
      clearSelection()
      return
    }
    if (trigger()?.contains(event.target)) {
      if (state.open) close(true)
      else open()
      return
    }
    const option = event.target.closest<HTMLElement>(`.catalog-picker-option`)
    if (option?.dataset.value && root.contains(option)) choose(option.dataset.value)
  }, { signal })

  root.addEventListener('mousedown', event => {
    if (event.target instanceof Element && event.target.closest(`.catalog-picker-option, .catalog-picker-empty`)) {
      event.preventDefault()
    }
  }, { signal })

  root.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return
    const option = event.target.closest<HTMLElement>(`.catalog-picker-option`)
    if (!option?.dataset.value || option.dataset.active === 'true') return
    state.highlight(option.dataset.value)
    refresh()
  }, { signal })

  // The search field is not part of the form value, so its edits stay inside.
  root.addEventListener('change', event => { if (event.target === search()) event.stopPropagation() }, { signal })
  root.addEventListener('input', event => {
    if (event.target !== search()) return
    event.stopPropagation()
    state.search((event.target as HTMLInputElement).value)
    refresh()
  }, { signal })

  root.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return
    if (event.target === trigger() && !state.open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        open()
      }
      return
    }
    if (!state.open) return
    if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
      return
    }
    if (event.target !== search() || event.ctrlKey || event.metaKey || event.altKey || (event.shiftKey && event.key !== 'Tab')) return
    if (event.key === 'Tab') {
      close(false)
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      if (!event.repeat) choose()
      return
    }
    const steps: Record<string, number> = {
      ArrowDown: 1,
      ArrowUp: -1,
      PageDown: 10,
      PageUp: -10,
      Home: Number.NEGATIVE_INFINITY,
      End: Number.POSITIVE_INFINITY,
    }
    const step = steps[event.key]
    if (step !== undefined) {
      event.preventDefault()
      state.move(step)
      refresh()
    }
  }, { signal })

  // The browser focuses the form input when it rejects it. The trigger is the part to use.
  root.addEventListener('focusin', event => {
    if (event.target === queryPart(root, 'value')) trigger()?.focus()
  }, { signal })

  const validate = () => {
    state.showValidation()
    refresh()
  }
  root.closest('form')?.addEventListener('submit', validate, { signal })
  connectFieldLifecycle(root, signal, {
    leave: () => {
      close()
      validate()
    },
    invalid: validate,
    reset: () => {
      state.reset()
      refresh()
    },
    noValidateChange: noValidate => {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      refresh()
    },
  })

  const stopOutside = observeInteractOutside(() => [popup(), trigger()], () => {
    if (state.open) close(false)
  })
  signal.addEventListener('abort', stopOutside, { once: true })

  if (state.config.liveText) {
    let timer: ReturnType<typeof setTimeout> | undefined
    const tick = () => {
      const now = Date.now()
      if (state.tick(now)) binding.render()
      timer = setTimeout(tick, 60_000 - now % 60_000)
    }
    tick()
    signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
  }

  return () => {
    events.abort()
    state.close()
  }
}
