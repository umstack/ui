import { CollectionState } from './collection.js'
import { LiveStatus } from './live-status.js'
import type { I18nContextValue } from './i18n/context.js'
import { alternateSearchText, foldSearchText, searchMatches } from './search-text.js'
import type { AutocompleteItem, SelectionMode, ValidationBehavior } from './types.js'

export interface AutocompleteOptions {
  items?: readonly AutocompleteItem[]
  selectionMode?: SelectionMode
  selectedKeys?: readonly string[]
  defaultSelectedKeys?: readonly string[]
  inputValue?: string
  defaultInputValue?: string
  open?: boolean
  defaultOpen?: boolean
  disabledKeys?: readonly string[]
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  allowsCustomValue?: boolean
  locale?: string
  i18n?: I18nContextValue
  filter?: false | ((text: string, query: string) => boolean)
  loading?: boolean
  menuTrigger?: 'focus' | 'input' | 'manual'
  virtualized?: boolean
  itemHeight?: number
  maxListboxHeight?: number
  name?: string
  label?: string
  errorMessage?: string
  validationBehavior?: ValidationBehavior
  onSelectionChange?: (keys: string[]) => void
  onInputChange?: (value: string) => void
  onOpenChange?: (open: boolean) => void
}
export interface AutocompleteRow {
  key: string
  section?: string
  heading?: string
  item?: AutocompleteItem
  position?: number
}
export interface AutocompleteWindow {
  rows: AutocompleteRow[]
  before: number
  after: number
  total: number
}

function sameStringArray(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

interface FoldedAutocompleteItem {
  text: string
  locale: string | undefined
  folded: string
}

const foldedAutocompleteCache = new WeakMap<AutocompleteItem, FoldedAutocompleteItem>()

function foldAutocompleteItem(item: AutocompleteItem, locale: string | undefined): string {
  const text = item.textValue ?? item.label
  const cached = foldedAutocompleteCache.get(item)
  if (cached) {
    if (cached.text === text && cached.locale === locale) return cached.folded
    const folded = foldSearchText(text, locale)
    cached.text = text
    cached.locale = locale
    cached.folded = folded
    return folded
  }
  const folded = foldSearchText(text, locale)
  foldedAutocompleteCache.set(item, { text, locale, folded })
  return folded
}

export function autocompleteContains(text: string, query: string, locale?: string) {
  return searchMatches(text, query, { locale })
}

/** Selection is keyed; input text and the active suggestion have independent state. */
export class AutocompleteState {
  options: AutocompleteOptions
  readonly collection = new CollectionState()
  private keys: string[]
  private text: string
  private opened: boolean
  private editing = false
  private pendingSelection = false
  private lastSelection = ''
  private cache = new Map<string, AutocompleteItem>()
  private currentItems: AutocompleteItem[] = []
  private currentItemSet = new Set<string>()
  private syncedItems: { item: AutocompleteItem; value: string; disabled: boolean | undefined }[] | undefined
  private syncedDisabledKeys: readonly string[] = []
  private syncedSelectedKeys: readonly string[] = []
  private syncedMultiple: boolean | undefined
  private syncedEditable: boolean | undefined
  private listeners = new Set<() => void>()
  private notifications: (() => void)[] | undefined
  private inputting = false
  activeKey: string | undefined
  private readonly live = new LiveStatus()
  private newestStatus = ''

  constructor(options: AutocompleteOptions = {}) {
    this.options = options
    this.keys = [...options.defaultSelectedKeys ?? []]
    this.text = options.defaultInputValue ?? ''
    this.opened = options.defaultOpen ?? false
    this.sync(options)
    if (options.defaultInputValue !== undefined) { this.text = options.defaultInputValue; this.editing = true }
  }
  /** Synchronize native controls before consumers observe a completed user change. */
  subscribe(listener: () => void) {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }
  /** Text for the live region: empty while closed, and held back while typing changes it quickly. */
  announcement(status: string): string {
    this.newestStatus = this.isOpen ? status : ''
    return this.live.text(this.newestStatus)
  }
  /** Call after a render that used `announcement`. `release` renders again when a held text is due. */
  announced(release: () => void): void {
    this.live.release = release
    this.live.say(this.newestStatus)
  }
  silence(): void { this.live.clear() }
  private change(update: () => void) {
    if (this.notifications) { update(); return }
    const notifications: (() => void)[] = []
    this.notifications = notifications
    try { update(); this.syncInternal() } finally { this.notifications = undefined }
    for (const listener of this.listeners) listener()
    for (const notify of notifications) notify()
  }
  private notify(callback: () => void) { this.notifications!.push(callback) }
  get multiple() { return this.options.selectionMode === 'multiple' }
  get editable() { return !this.options.disabled && !this.options.readOnly }
  private selectedKeySet(): Set<string> {
    const source = this.options.selectedKeys ?? this.keys
    const set = new Set<string>()
    for (const key of source) {
      set.add(key)
      if (!this.multiple) break
    }
    return set
  }
  get selectedKeys() { return [...this.selectedKeySet()] }
  get selectedItems() {
    const result: AutocompleteItem[] = []
    for (const key of this.selectedKeySet()) result.push(this.cache.get(key) ?? { value: key, label: key })
    return result
  }
  get inputValue() { return this.options.inputValue ?? this.text }
  get isOpen() { return this.editable && (this.options.open ?? this.opened) }
  get itemHeight() { return Math.max(24, Number.isFinite(this.options.itemHeight) ? this.options.itemHeight! : 40) }
  get maxListboxHeight() { return Math.max(this.itemHeight, Number.isFinite(this.options.maxListboxHeight) ? this.options.maxListboxHeight! : 256) }
  get virtualized() { return this.options.virtualized ?? this.currentItems.length > 50 }
  private getFiltered(): readonly AutocompleteItem[] {
    const query = !this.multiple && !this.editing ? '' : this.inputValue
    if (!query || this.options.filter === false || !this.currentItems.length) return this.currentItems
    const { filter } = this.options
    const locale = this.options.locale ?? this.options.i18n?.locale
    if (filter) return this.currentItems.filter(item => filter.call(this.options, item.textValue ?? item.label, query))
    const normalizedQuery = foldSearchText(query, locale)
    const matching = (wanted: string) =>
      this.currentItems.filter(item => foldAutocompleteItem(item, locale).includes(wanted))
    const direct = matching(normalizedQuery)
    if (direct.length) return direct
    const alternate = alternateSearchText(query, locale)
    return alternate ? matching(alternate) : direct
  }
  get filteredItems() {
    const filtered = this.getFiltered()
    return filtered === this.currentItems ? [...filtered] : filtered as AutocompleteItem[]
  }
  get rows(): AutocompleteRow[] {
    return this.createWindow(this.getFiltered()).rows
  }
  window(scrollTop = 0): AutocompleteWindow {
    return this.createWindow(this.getFiltered(), this.virtualized ? scrollTop : undefined)
  }
  private createWindow(items: readonly AutocompleteItem[], scrollTop?: number): AutocompleteWindow {
    const groups = new Map<string | undefined, AutocompleteItem[]>()
    let headings = 0
    for (const item of items) {
      let group = groups.get(item.section)
      if (!group) {
        if (item.section) headings++
        group = []
        groups.set(item.section, group)
      }
      group.push(item)
    }
    const length = items.length + headings
    const start = scrollTop === undefined ? 0 : Math.max(0, Math.min(length - 1, Math.floor(scrollTop / this.itemHeight)) - 2)
    const end = scrollTop === undefined ? length : Math.min(length, start + Math.ceil(this.maxListboxHeight / this.itemHeight) + 5)
    const rows: AutocompleteRow[] = []
    let offset = 0
    let position = 0
    for (const [section, group] of groups) {
      if (section) {
        if (offset >= start && offset < end) rows.push({ key: `section:${section}`, section, heading: section })
        offset++
      }
      // Skip offscreen items without allocating their row metadata.
      for (let index = Math.max(0, start - offset); index < Math.min(group.length, end - offset); index++) {
        const item = group[index]!
        rows.push({ key: `item:${item.value}`, section, item, position: position + index + 1 })
      }
      offset += group.length
      position += group.length
      if (offset >= end) break
    }
    return { rows, before: start * this.itemHeight, after: (length - end) * this.itemHeight, total: items.length }
  }
  get formValues() {
    if (this.multiple) return this.selectedKeys
    if (this.options.allowsCustomValue) return this.inputValue ? [this.inputValue] : []
    return this.selectedItems[0]?.label === this.inputValue ? this.selectedKeys : []
  }
  get validationMessage() {
    if (!this.editable) return ''
    if (this.options.errorMessage) return this.options.errorMessage
    const { i18n } = this.options
    if (this.options.required && !this.formValues.length) {
      return this.multiple
        ? (i18n?.t('autocomplete.requiredMultiple', 'Select at least one option.') ?? 'Select at least one option.')
        : (i18n?.t('autocomplete.requiredSingle', 'Select an option.') ?? 'Select an option.')
    }
    if (!this.multiple && this.inputValue && !this.formValues.length) {
      return i18n?.t('autocomplete.chooseFromList', 'Choose an option from the list.') ?? 'Choose an option from the list.'
    }
    return ''
  }
  private selectionSignature(): string {
    const items = this.selectedItems
    if (!items.length) return ''
    if (items.length === 1) return `${items[0]!.value}\0${items[0]!.label}`
    return items.map(item => `${item.value}\0${item.label}`).join('\x01')
  }
  private reconcileAfterSync() {
    const signature = this.selectionSignature()
    if (!this.multiple && (signature !== this.lastSelection || this.pendingSelection)) {
      // Accepting a controlled clear while typing must retain the user's draft.
      if (!(this.inputting && this.editing && !(this.options.selectedKeys ?? this.keys).length)) {
        this.text = this.selectedItems[0]?.label ?? ''
        this.editing = false
      }
    }
    this.lastSelection = signature
    this.pendingSelection = false
    if (this.activeKey !== undefined) {
      const filtered = this.getFiltered()
      if (!filtered.some(item => item.value === this.activeKey && !this.isDisabled(item.value))) {
        this.activeKey = filtered.find(item => !this.isDisabled(item.value))?.value
      }
    }
  }
  private syncInternal() {
    for (const key of this.selectedKeys) {
      if (!this.cache.has(key)) this.cache.set(key, { value: key, label: key })
    }
    this.reconcileAfterSync()
  }
  /** Compares contents, because reactive owners edit the same array or item in place. Labels are read live. */
  private itemsChanged(next: readonly AutocompleteItem[]) {
    const synced = this.syncedItems
    return !synced || synced.length !== next.length || next.some((item, index) => {
      const previous = synced[index]!
      return previous.item !== item || previous.value !== item.value || previous.disabled !== item.disabled
    })
  }
  sync(options: AutocompleteOptions) {
    this.options = options
    const nextItems = options.items ?? []
    const itemsChanged = this.itemsChanged(nextItems)
    if (itemsChanged) {
      const dedup = new Map<string, AutocompleteItem>()
      for (const item of nextItems) dedup.set(item.value, item)
      this.currentItems = [...dedup.values()]
      this.currentItemSet = new Set(dedup.keys())
      this.syncedItems = nextItems.map(item => ({ item, value: item.value, disabled: item.disabled }))
    }
    const selected = this.selectedKeySet()
    const currentSelected = [...selected]
    const nextDisabled = options.disabledKeys ?? []
    const collectionChanged = itemsChanged
      || this.multiple !== this.syncedMultiple
      || this.editable !== this.syncedEditable
      || !sameStringArray(currentSelected, this.syncedSelectedKeys)
      || !sameStringArray(nextDisabled, this.syncedDisabledKeys)
    if (itemsChanged) {
      // Keep only selected metadata when asynchronous results replace the list.
      const nextCache = new Map<string, AutocompleteItem>()
      for (const key of selected) {
        const existing = this.cache.get(key)
        if (existing) nextCache.set(key, existing)
      }
      for (const item of this.currentItems) nextCache.set(item.value, item)
      for (const key of selected) if (!nextCache.has(key)) nextCache.set(key, { value: key, label: key })
      this.cache = nextCache
    } else {
      for (const key of selected) if (!this.cache.has(key)) this.cache.set(key, { value: key, label: key })
    }
    if (collectionChanged) {
      this.syncedMultiple = this.multiple
      this.syncedEditable = this.editable
      this.syncedSelectedKeys = currentSelected
      this.syncedDisabledKeys = [...nextDisabled]
      this.updateCollection()
    }
    this.reconcileAfterSync()
    if (!this.notifications) for (const listener of this.listeners) listener()
  }
  private updateCollection() {
    this.collection.update({ selectionMode: this.multiple ? 'multiple' : 'single', selectedKeys: this.selectedKeys,
      disabled: !this.editable, disabledKeys: this.options.disabledKeys }, [...this.cache.values()].map(item => ({ key: item.value, textValue: item.textValue ?? item.label, disabled: item.disabled })))
  }
  isDisabled(key: string) { return this.collection.isDisabled(key) }
  setSelectedKeys(keys: readonly string[]) {
    this.keys = [...keys]
    this.pendingSelection = true
    this.sync(this.options)
  }
  setInputValue(value: string) { this.text = value; this.editing = true; this.activeKey = undefined }
  setOpen(value: boolean) { this.opened = value; if (!value) this.activeKey = undefined }
  requestOpen(value: boolean) {
    if (value && !this.editable || value === this.isOpen) return
    this.change(() => {
      this.setOpen(value)
      this.notify(() => this.options.onOpenChange?.(value))
    })
  }
  private selection(keys: string[]) {
    const changed = !sameStringArray(keys, this.selectedKeys)
    if (this.options.selectedKeys === undefined) this.keys = keys
    this.updateCollection()
    if (changed) this.notify(() => this.options.onSelectionChange?.([...keys]))
  }
  private query(value: string) {
    const changed = value !== this.inputValue
    this.text = value
    if (changed) this.notify(() => this.options.onInputChange?.(value))
  }
  input(value: string) {
    if (!this.editable) return
    this.inputting = true
    try {
      this.change(() => {
        this.editing = true
        this.activeKey = undefined
        if (!this.multiple && (this.options.selectedKeys ?? this.keys).length) this.selection([])
        this.query(value)
        this.lastSelection = this.selectionSignature()
        if (this.options.menuTrigger !== 'manual') this.requestOpen(true)
      })
    } finally { this.inputting = false }
  }
  select(key: string) {
    if (!this.editable || this.isDisabled(key) || !this.currentItemSet.has(key)) return
    this.change(() => {
      const next = this.multiple ? this.collection.toggle(key) : [key]
      if (next) this.selection(next)
      this.editing = false
      this.pendingSelection = !this.multiple
      this.query(this.multiple ? '' : this.cache.get(key)!.label)
      if (!this.multiple) this.requestOpen(false)
      this.activeKey = undefined
    })
  }
  remove(key: string) {
    if (!this.editable || this.isDisabled(key)) return
    const selected = this.selectedKeySet()
    if (!selected.delete(key)) return
    this.change(() => this.selection([...selected]))
  }
  clear() {
    if (!this.editable) return
    this.change(() => {
      const kept: string[] = []
      for (const key of this.selectedKeySet()) if (this.isDisabled(key)) kept.push(key)
      this.selection(kept)
      this.query('')
      this.editing = false
      this.activeKey = undefined
      this.pendingSelection = !this.multiple
    })
  }
  navigate(direction: -1 | 1 | 'first' | 'last') {
    if (!this.editable) return
    this.requestOpen(true)
    const filtered = this.getFiltered()
    if (!filtered.length) { this.activeKey = undefined; return }
    if (direction === 'first') {
      for (let i = 0; i < filtered.length; i++) {
        const key = filtered[i]!.value
        if (!this.isDisabled(key)) { this.activeKey = key; return }
      }
      this.activeKey = undefined
      return
    }
    if (direction === 'last') {
      for (let i = filtered.length - 1; i >= 0; i--) {
        const key = filtered[i]!.value
        if (!this.isDisabled(key)) { this.activeKey = key; return }
      }
      this.activeKey = undefined
      return
    }
    let currentIndex = -1
    if (this.activeKey !== undefined) {
      for (let i = 0; i < filtered.length; i++) {
        if (filtered[i]!.value === this.activeKey) { currentIndex = i; break }
      }
    }
    if (currentIndex < 0) {
      if (direction === 1) {
        for (let i = 0; i < filtered.length; i++) {
          const key = filtered[i]!.value
          if (!this.isDisabled(key)) { this.activeKey = key; return }
        }
      } else {
        for (let i = filtered.length - 1; i >= 0; i--) {
          const key = filtered[i]!.value
          if (!this.isDisabled(key)) { this.activeKey = key; return }
        }
      }
      this.activeKey = undefined
      return
    }
    for (let i = currentIndex + direction; i >= 0 && i < filtered.length; i += direction) {
      const key = filtered[i]!.value
      if (!this.isDisabled(key)) { this.activeKey = key; return }
    }
  }
  reset() {
    this.keys = [...this.options.defaultSelectedKeys ?? []]
    this.text = this.options.defaultInputValue ?? ''
    this.editing = this.options.defaultInputValue !== undefined
    this.opened = false
    this.activeKey = undefined
    this.pendingSelection = true
    this.sync(this.options)
    if (this.options.defaultInputValue !== undefined) { this.text = this.options.defaultInputValue; this.editing = true }
  }
}
