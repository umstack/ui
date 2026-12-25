import { mergeAriaIds } from './a11y.js'
import { observeInteractOutside } from './interact-outside.js'
import { foldSearchText } from './search-text.js'
import type { ValidationBehavior } from './types.js'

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
  invalid: string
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
}

export interface CatalogPickerView {
  value: string
  selected: CatalogPickerItem | undefined
  displayText: string
  empty: boolean
  open: boolean
  query: string
  entries: CatalogPickerEntry[]
  activeId: string | undefined
  labels: CatalogPickerLabels
  triggerLabel: string | undefined
  triggerLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  showClear: boolean
  status: string
}

export interface CatalogPickerConfig<TOptions extends CatalogPickerOptions = CatalogPickerOptions> {
  prefix: string
  defaultLabels: CatalogPickerLabels
  resolveItems: (options: TOptions) => readonly CatalogPickerItem[]
  normalizeValue?: (value: string, items: readonly CatalogPickerItem[]) => string
  searchItems?: (items: readonly CatalogPickerItem[], query: string, locale: string) => CatalogPickerItem[]
  /** Optional interval (ms) to re-resolve dynamic items (such as live times) while the popup is open. */
  refreshIntervalMs?: number
}

/** Default ranked search across value, label, secondary text, trailing code, and keywords. */
export function filterCatalogItems(
  items: readonly CatalogPickerItem[],
  query: string,
  locale = 'en',
): CatalogPickerItem[] {
  const text = foldSearchText(query.trim(), locale)
  if (!text) return [...items]
  const words = text.split(/\s+/)
  const rank = (item: CatalogPickerItem): number => {
    const value = foldSearchText(item.value, locale)
    const label = foldSearchText(item.label, locale)
    const secondary = item.secondary ? foldSearchText(item.secondary, locale) : ''
    const trailing = item.trailing ? foldSearchText(item.trailing, locale) : ''
    const keywords = item.keywords?.map(keyword => foldSearchText(keyword, locale)) ?? []

    if (value === text || trailing === text || keywords.includes(text)) return 0
    if (label.startsWith(text) || secondary.startsWith(text) || value.startsWith(text)) return 1
    if (keywords.some(keyword => keyword.startsWith(text))) return 2
    const combined = `${label} ${secondary} ${value} ${trailing} ${keywords.join(' ')}`
    if (words.every(word => combined.includes(word))) return 3
    return -1
  }
  const buckets: CatalogPickerItem[][] = [[], [], [], []]
  for (const item of items) {
    const score = rank(item)
    if (score >= 0) buckets[score]!.push(item)
  }
  return buckets.flat()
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
  private cachedItems: readonly CatalogPickerItem[] = []
  private itemsDirty = true

  constructor(id: string, config: CatalogPickerConfig<TOptions>, options: TOptions) {
    this.id = id
    this.config = config
    this.options = options
    this.internalValue = options.defaultValue ?? ''
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get locale(): string { return this.options.locale ?? 'en' }
  private get labels(): CatalogPickerLabels { return { ...this.config.defaultLabels, ...this.options.labels } }

  get open(): boolean { return this.openState }

  get items(): readonly CatalogPickerItem[] {
    if (this.itemsDirty) {
      this.cachedItems = this.config.resolveItems(this.options)
      this.itemsDirty = false
    }
    return this.cachedItems
  }

  invalidateItems(): void {
    this.itemsDirty = true
  }

  private normalize(raw: string): string {
    if (!raw) return ''
    return this.config.normalizeValue ? this.config.normalizeValue(raw, this.items) : raw
  }

  get value(): string {
    const raw = this.options.value !== undefined ? this.options.value : this.internalValue
    return this.normalize(raw)
  }

  sync(options: TOptions): void {
    this.options = options
    this.itemsDirty = true
    if (this.locked && this.openState) this.close()
  }

  show(): boolean {
    if (this.locked) return false
    this.openState = true
    this.queryState = ''
    this.activeValue = this.value || this.firstEnabled(this.items)?.value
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
    const current = this.activeValue ? matches.find(item => item.value === this.activeValue && !item.disabled) : undefined
    this.activeValue = current?.value ?? this.firstEnabled(matches)?.value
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
    const search = this.config.searchItems ?? filterCatalogItems
    return search(this.items, this.queryState, this.locale)
  }

  get view(): CatalogPickerView {
    const labels = this.labels
    const value = this.value
    const items = this.items
    const selected = value ? items.find(item => item.value === value) : undefined
    const placeholder = this.options.placeholder ?? labels.placeholder
    const filtered = this.filteredItems()
    const active = this.activeValue && filtered.some(item => item.value === this.activeValue && !item.disabled)
      ? this.activeValue
      : this.firstEnabled(filtered)?.value

    const entries: CatalogPickerEntry[] = filtered.map((item, index) => ({
      ...item,
      id: `${this.id}-opt-${index}`,
      active: item.value === active,
      selected: item.value === value,
    }))
    const activeEntry = entries.find(entry => entry.active)

    const behavior: ValidationBehavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    let validationError = ''
    if (this.options.required && !value) validationError = labels.required
    else if (value && !selected) validationError = labels.invalid

    const externalError = this.options.errorMessage ?? ''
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
      displayText: selected ? selected.label : placeholder,
      empty: !selected,
      open: this.openState,
      query: this.queryState,
      entries,
      activeId: activeEntry?.id,
      labels,
      triggerLabel,
      triggerLabelledby,
      describedBy,
      error,
      customValidity,
      behavior,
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

function queryPart<T extends HTMLElement = HTMLElement>(root: HTMLElement, prefix: string, name: string): T | null {
  return root.querySelector<T>(`.${prefix}-${name}`)
}

function syncPopover(popup: HTMLElement | null, open: boolean): void {
  if (!popup?.isConnected) return
  if (typeof popup.showPopover === 'function') {
    try {
      if (popup.matches(':popover-open') === open) return
      if (open) popup.showPopover()
      else popup.hidePopover()
      return
    } catch {
      // Fall back to hidden attribute when popover API is unavailable or blocked.
    }
  }
  popup.hidden = !open
}

/** Applies live DOM values, native validity, popover state, and active-item scrolling. */
export function syncCatalogPicker<TOptions extends CatalogPickerOptions>(
  root: HTMLElement,
  state: CatalogPickerState<TOptions>,
): void {
  const { prefix } = state.config
  const { view } = state
  const hiddenInput = queryPart<HTMLInputElement>(root, prefix, 'value')
  if (hiddenInput) {
    if (hiddenInput.value !== view.value) hiddenInput.value = view.value
    hiddenInput.setCustomValidity(view.customValidity)
  }
  const searchInput = queryPart<HTMLInputElement>(root, prefix, 'search')
  if (searchInput && searchInput.value !== view.query) searchInput.value = view.query

  const popup = queryPart(root, prefix, 'popup')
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
  const { prefix, refreshIntervalMs } = state.config
  const events = new AbortController()
  const { signal } = events
  const resets = new Set<ReturnType<typeof setTimeout>>()
  let tickTimer: ReturnType<typeof setInterval> | undefined

  const trigger = () => queryPart<HTMLButtonElement>(root, prefix, 'trigger')
  const clearBtn = () => queryPart<HTMLButtonElement>(root, prefix, 'clear')
  const search = () => queryPart<HTMLInputElement>(root, prefix, 'search')
  const popup = () => queryPart(root, prefix, 'popup')

  const stopRefresh = () => {
    if (tickTimer !== undefined) {
      clearInterval(tickTimer)
      tickTimer = undefined
    }
  }
  const startRefresh = () => {
    if (!refreshIntervalMs || tickTimer !== undefined) return
    tickTimer = setInterval(() => {
      if (!state.open) return stopRefresh()
      state.invalidateItems()
      refresh()
    }, refreshIntervalMs)
  }

  const refresh = () => {
    syncCatalogPicker(root, state)
    binding.render()
  }

  const close = (restoreFocus = false) => {
    if (!state.open) return
    state.close()
    stopRefresh()
    syncPopover(popup(), false)
    if (restoreFocus) trigger()?.focus()
    binding.onOpenChange?.(false)
    refresh()
  }

  const open = () => {
    if (state.open || !state.show()) return
    syncPopover(popup(), true)
    startRefresh()
    binding.onOpenChange?.(true)
    refresh()
    search()?.focus()
  }

  const choose = (value?: string) => {
    const wasOpen = state.open
    const { changed, nextValue } = state.select(value)
    stopRefresh()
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

  const control = queryPart(root, prefix, 'control')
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
    const option = event.target.closest<HTMLElement>(`.${prefix}-option`)
    if (option?.dataset.value && root.contains(option)) choose(option.dataset.value)
  }, { signal })

  root.addEventListener('mousedown', event => {
    if (event.target instanceof Element && event.target.closest(`.${prefix}-option, .${prefix}-empty`)) {
      event.preventDefault()
    }
  }, { signal })

  root.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return
    const option = event.target.closest<HTMLElement>(`.${prefix}-option`)
    if (!option?.dataset.value || option.dataset.active === 'true') return
    state.highlight(option.dataset.value)
    refresh()
  }, { signal })

  root.addEventListener('input', event => {
    if (event.target === search()) {
      state.search((event.target as HTMLInputElement).value)
      refresh()
    }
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

  root.addEventListener('focusout', event => {
    if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return
    queueMicrotask(() => {
      if (signal.aborted) return
      const active = root.ownerDocument.activeElement
      if (root.contains(active)) return
      if (state.open) close(false)
      state.showValidation()
      refresh()
    })
  }, { signal })

  root.addEventListener('invalid', () => {
    state.showValidation()
    refresh()
    trigger()?.focus()
  }, { capture: true, signal })

  const stopOutside = observeInteractOutside(() => [popup(), trigger()], () => {
    if (state.open) close(false)
  })
  signal.addEventListener('abort', stopOutside, { once: true })

  const form = root.closest('form')
  if (form) {
    form.addEventListener('submit', () => {
      state.showValidation()
      refresh()
    }, { signal })
    form.addEventListener('reset', event => {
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
    stopRefresh()
    for (const task of resets) clearTimeout(task)
    resets.clear()
    if (state.open) state.close()
  }
}
