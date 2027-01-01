import { inlineArrowStep } from './direction.js'
import type { Orientation, SelectionMode } from './types.js'

export interface CollectionItem {
  key: string
  textValue: string
  disabled?: boolean
  /** Keeps its selection, but ranges and select-all skip it. Used for collapsed tree items. */
  hidden?: boolean
}

export interface CollectionOptions {
  selectionMode?: SelectionMode | 'none'
  selectedKeys?: Iterable<string>
  defaultSelectedKeys?: Iterable<string>
  disabledKeys?: Iterable<string>
  disabled?: boolean
  disallowEmptySelection?: boolean
  orientation?: Orientation
  loop?: boolean
  closeOnSelect?: boolean
  onSelectionChange?: (keys: string[]) => void
  onAction?: (key: string) => void
  onClose?: (reason: 'select' | 'escape' | 'tab') => void
}

/** Shared keyed selection; focus remains separate from selection. */
export class CollectionState {
  private options: CollectionOptions = {}
  private current = new Set<string>()
  private items = new Map<string, CollectionItem>()
  private orderedKeys: string[] = []
  private positions = new Map<string, number>()
  private disabled = new Set<string>()
  private initialized = false

  update(options: CollectionOptions, items: readonly CollectionItem[]) {
    this.options = { ...options, selectedKeys: options.selectedKeys === undefined ? undefined : [...options.selectedKeys] }
    this.items = new Map()
    this.orderedKeys = []
    this.positions = new Map()
    for (const item of items) {
      // Replacing duplicate metadata must retain the key's first position.
      if (!this.items.has(item.key)) {
        this.positions.set(item.key, this.orderedKeys.length)
        this.orderedKeys.push(item.key)
      }
      this.items.set(item.key, item)
    }
    this.disabled = new Set(options.disabledKeys)
    if (!this.initialized) {
      this.current = new Set(options.defaultSelectedKeys)
      this.initialized = true
    }
  }

  get mode() { return this.options.selectionMode ?? 'none' }
  get selectedKeys(): string[] {
    if (this.mode === 'none') return []
    const keys = new Set<string>()
    for (const key of this.options.selectedKeys ?? this.current) {
      if (!this.items.has(key)) continue
      keys.add(key)
      if (this.mode === 'single') break
    }
    return [...keys]
  }
  isDisabled(key: string) { return Boolean(this.options.disabled || this.disabled.has(key) || this.items.get(key)?.disabled) }

  /** Reflect an explicitly changed child selection prop without sending a user notification. */
  setSelected(key: string, selected: boolean) {
    if (selected) {
      if (this.mode === 'single') this.current.clear()
      this.current.add(key)
    } else this.current.delete(key)
  }

  private accept(next: Set<string>, previous = this.selectedKeys): string[] | undefined {
    if (this.options.disallowEmptySelection && !next.size) return
    if (previous.length === next.size && previous.every(key => next.has(key))) return
    if (this.options.selectedKeys === undefined) this.current = next
    return [...next]
  }

  toggle(key: string): string[] | undefined {
    if (this.mode === 'none' || !this.items.has(key) || this.isDisabled(key)) return
    const previous = this.selectedKeys
    const next = new Set(previous)
    if (next.has(key)) next.delete(key)
    else {
      if (this.mode === 'single') next.clear()
      next.add(key)
    }
    return this.accept(next, previous)
  }

  selectRange(from: string, to: string, baseline?: Iterable<string>): string[] | undefined {
    if (this.mode !== 'multiple' || this.options.disabled) return
    const start = this.positions.get(from)
    const end = this.positions.get(to)
    if (start === undefined || end === undefined) return
    const previous = this.selectedKeys
    const next = new Set<string>()
    for (const key of baseline ?? previous) { if (this.items.has(key)) next.add(key) }
    for (const key of previous) { if (this.isDisabled(key)) next.add(key) }
    for (let index = Math.min(start, end); index <= Math.max(start, end); index++) {
      const key = this.orderedKeys[index]!
      if (!this.isDisabled(key) && !this.items.get(key)!.hidden) next.add(key)
    }
    return this.accept(next, previous)
  }

  toggleAll(): string[] | undefined {
    if (this.mode !== 'multiple' || this.options.disabled) return
    const previous = this.selectedKeys
    const keys: string[] = []
    for (const key of this.orderedKeys) {
      if (!this.isDisabled(key) && !this.items.get(key)!.hidden) keys.push(key)
    }
    const next = new Set(previous)
    const clear = keys.every(key => next.has(key)) && !this.options.disallowEmptySelection
    for (const key of keys) { if (clear) next.delete(key); else next.add(key) }
    return this.accept(next, previous)
  }
}

function isAscii(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) > 127) return false
  }
  return true
}

function normalizeTypeahead(value: string): string {
  return isAscii(value)
    ? value.toLocaleLowerCase()
    : value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase()
}

/** Buffered, accent-insensitive label navigation with repeated-character cycling. */
export class CollectionTypeahead {
  private query = ''
  private lastTime = 0
  reset() { this.query = ''; this.lastTime = 0 }

  search(items: readonly CollectionItem[], current: string | undefined, character: string, time = Date.now()): string | undefined {
    if (time - this.lastTime > 500) this.query = ''
    this.lastTime = time
    this.query += normalizeTypeahead(character)
    if (!items.length) return undefined
    let firstLetter: string | undefined
    let repeated = true
    for (const letter of this.query) {
      if (firstLetter === undefined) firstLetter = letter
      else if (letter !== firstLetter) { repeated = false; break }
    }
    const query = repeated ? firstLetter! : this.query
    const start = current === undefined ? -1 : items.findIndex(item => item.key === current)
    const initialOffset = repeated || this.query.length === 1 ? 1 : 0
    for (let count = 0; count < items.length; count++) {
      const item = items[(start + initialOffset + count + items.length) % items.length]
      if (item && normalizeTypeahead(item.textValue.trim()).startsWith(query)) return item.key
    }
    return undefined
  }
}

/** DOM behavior shared by framework adapters. Metadata is authored by the adapter; this owns ARIA and focus. */
export class CollectionController {
  readonly state = new CollectionState()
  private options: CollectionOptions = {}
  private nodes = new Map<string, HTMLElement>()
  private candidateKeys: string[] = []
  private candidateIndex = new Map<string, number>()
  private activeKey: string | undefined
  private paintedSelected = new Set<string>()
  private seeds = new Map<HTMLElement, { key: string; selected: string | null }>()
  private typeahead = new CollectionTypeahead()
  private focused: HTMLElement | undefined
  private focusInside = false
  private anchor: string | undefined
  private rangeBaseline: string[] | undefined

  constructor(private root: HTMLElement, private kind: 'listbox' | 'menu') {}

  update(options: CollectionOptions) {
    this.options = options
    const nodes = [...this.root.querySelectorAll<HTMLElement>('[data-collection-item]')]
      .filter(node => node.closest('[data-collection]') === this.root)
    this.nodes = new Map()
    const items: CollectionItem[] = []
    const defaultSelected: string[] | undefined = options.defaultSelectedKeys === undefined ? [] : undefined
    for (const node of nodes) {
      const key = node.dataset.key!
      this.nodes.set(key, node)
      items.push({ key, textValue: node.dataset.textValue ?? node.textContent ?? '', disabled: node.hasAttribute('data-item-disabled') })
      if (defaultSelected && node.getAttribute('data-selected-prop') === 'true') defaultSelected.push(key)
    }
    this.state.update({ ...options, defaultSelectedKeys: options.defaultSelectedKeys ?? defaultSelected }, items)
    const nextSeeds = new Map<HTMLElement, { key: string; selected: string | null }>()
    for (const node of nodes) {
      const key = node.dataset.key!
      const selected = node.getAttribute('data-selected-prop')
      const previous = this.seeds.get(node)
      if (selected !== null && ((previous && (previous.selected !== selected || previous.key !== key))
        || (!previous && selected === 'true' && options.defaultSelectedKeys === undefined))) this.state.setSelected(key, selected === 'true')
      nextSeeds.set(node, { key, selected })
    }
    this.seeds = nextSeeds
    this.candidateKeys = []
    this.candidateIndex = new Map()
    if (!this.options.disabled) {
      for (const key of this.nodes.keys()) {
        if (this.kind === 'menu' || !this.state.isDisabled(key)) {
          this.candidateIndex.set(key, this.candidateKeys.length)
          this.candidateKeys.push(key)
        }
      }
    }
    this.paint()
  }

  private candidates(): CollectionItem[] {
    const result: CollectionItem[] = []
    for (const key of this.candidateKeys) {
      const node = this.nodes.get(key)!
      result.push({ key, textValue: node.dataset.textValue ?? node.textContent ?? '' })
    }
    return result
  }

  private resolveActive(selected: Set<string>): string | undefined {
    const focusedKey = this.focused?.dataset.key
    if (focusedKey !== undefined && this.candidateIndex.has(focusedKey)) return focusedKey
    for (const key of this.candidateKeys) {
      if (selected.has(key) && !this.state.isDisabled(key)) return key
    }
    for (const key of this.candidateKeys) {
      if (!this.state.isDisabled(key)) return key
    }
    return this.candidateKeys[0]
  }

  private applyItemSelection(node: HTMLElement, isSelected: boolean, attrName: string) {
    if (isSelected) {
      if (node.dataset.selected !== 'true') node.dataset.selected = 'true'
    } else if (node.hasAttribute('data-selected')) {
      node.removeAttribute('data-selected')
    }
    // Without a mode nothing is selectable, but an option may still show authored state.
    if (this.state.mode === 'none' && !(isSelected && attrName === 'aria-selected')) {
      if (node.hasAttribute(attrName)) node.removeAttribute(attrName)
    } else {
      const next = String(isSelected)
      if (node.getAttribute(attrName) !== next) node.setAttribute(attrName, next)
    }
  }

  private paint() {
    const selected = new Set(this.state.selectedKeys)
    const focusedKey = this.focused?.dataset.key
    const active = this.resolveActive(selected)
    const rootTabIndex = active !== undefined || this.options.disabled ? '-1' : '0'
    if (this.root.getAttribute('tabindex') !== rootTabIndex) this.root.setAttribute('tabindex', rootTabIndex)
    const orientation = this.options.orientation ?? 'vertical'
    if (this.root.getAttribute('aria-orientation') !== orientation) this.root.setAttribute('aria-orientation', orientation)
    if (this.options.disabled) {
      if (this.root.getAttribute('aria-disabled') !== 'true') this.root.setAttribute('aria-disabled', 'true')
    } else if (this.root.hasAttribute('aria-disabled')) {
      this.root.removeAttribute('aria-disabled')
    }
    if (this.kind === 'listbox' && this.state.mode === 'multiple') {
      if (this.root.getAttribute('aria-multiselectable') !== 'true') this.root.setAttribute('aria-multiselectable', 'true')
    } else if (this.root.hasAttribute('aria-multiselectable')) {
      this.root.removeAttribute('aria-multiselectable')
    }
    const role = this.kind === 'listbox' ? 'option' : this.state.mode === 'multiple' ? 'menuitemcheckbox' : this.state.mode === 'single' ? 'menuitemradio' : 'menuitem'
    const unusedAttr = this.kind === 'listbox' ? 'aria-checked' : 'aria-selected'
    const selectionAttr = this.kind === 'listbox' ? 'aria-selected' : 'aria-checked'
    for (const [key, node] of this.nodes) {
      const disabled = this.state.isDisabled(key)
      const isSelected = this.state.mode === 'none' ? node.dataset.selectedProp === 'true' : selected.has(key)
      const tabIndex = key === active ? '0' : '-1'
      if (node.getAttribute('tabindex') !== tabIndex) node.setAttribute('tabindex', tabIndex)
      if (node.getAttribute('role') !== role) node.setAttribute('role', role)
      if (disabled) {
        if (node.dataset.disabled !== 'true') node.dataset.disabled = 'true'
        if (node.getAttribute('aria-disabled') !== 'true') node.setAttribute('aria-disabled', 'true')
      } else {
        if (node.hasAttribute('data-disabled')) node.removeAttribute('data-disabled')
        if (node.hasAttribute('aria-disabled')) node.removeAttribute('aria-disabled')
      }
      if (node.hasAttribute(unusedAttr)) node.removeAttribute(unusedAttr)
      this.applyItemSelection(node, isSelected, selectionAttr)
    }
    this.activeKey = active
    this.paintedSelected = selected
    const lostFocus = this.focused && !this.root.contains(this.focused) && document.activeElement === document.body
    const disabledFocus = this.focused === document.activeElement && (focusedKey === undefined || !this.candidateIndex.has(focusedKey))
    const populatedFocus = document.activeElement === this.root && active !== undefined
    if (!this.options.disabled && this.focusInside && (lostFocus || disabledFocus || populatedFocus)) this.focus(active)
  }

  private paintFocus() {
    const active = this.resolveActive(this.paintedSelected)
    if (active !== this.activeKey) {
      if (this.activeKey !== undefined) {
        const previous = this.nodes.get(this.activeKey)
        if (previous && previous.getAttribute('tabindex') !== '-1') previous.setAttribute('tabindex', '-1')
      }
      if (active !== undefined) {
        const next = this.nodes.get(active)
        if (next && next.getAttribute('tabindex') !== '0') next.setAttribute('tabindex', '0')
      }
      this.activeKey = active
    }
    const rootTabIndex = active !== undefined || this.options.disabled ? '-1' : '0'
    if (this.root.getAttribute('tabindex') !== rootTabIndex) this.root.setAttribute('tabindex', rootTabIndex)
    const focusedKey = this.focused?.dataset.key
    const disabledFocus = this.focused === document.activeElement && (focusedKey === undefined || !this.candidateIndex.has(focusedKey))
    const populatedFocus = document.activeElement === this.root && active !== undefined
    if (!this.options.disabled && this.focusInside && (disabledFocus || populatedFocus)) this.focus(active)
  }

  private paintSelection() {
    const selected = new Set(this.state.selectedKeys)
    const selectionAttr = this.kind === 'listbox' ? 'aria-selected' : 'aria-checked'
    for (const key of this.paintedSelected) {
      if (!selected.has(key)) {
        const node = this.nodes.get(key)
        if (node) this.applyItemSelection(node, false, selectionAttr)
      }
    }
    for (const key of selected) {
      if (!this.paintedSelected.has(key)) {
        const node = this.nodes.get(key)
        if (node) this.applyItemSelection(node, true, selectionAttr)
      }
    }
    this.paintedSelected = selected
    this.paintFocus()
  }

  focus(key?: string, options?: FocusOptions) {
    let node = key !== undefined
      ? this.nodes.get(key)
      : (this.activeKey !== undefined ? this.nodes.get(this.activeKey) : undefined)
    if (!node && key === undefined) {
      for (const item of this.nodes.values()) {
        if (item.tabIndex === 0) { node = item; break }
      }
    }
    const target = node ?? this.root
    target.focus(options)
    if (!options?.preventScroll) node?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }

  focusIn(event: FocusEvent) {
    if (event.target === this.root) {
      this.focusInside = true
      this.focused = undefined
      this.paintFocus()
      return
    }
    const node = this.eventItem(event)
    if (!node) return
    this.focused = node
    this.focusInside = true
    this.paintFocus()
  }
  focusOut(event: FocusEvent) {
    if (!event.relatedTarget || !this.root.contains(event.relatedTarget as Node)) {
      this.focusInside = false
      this.typeahead.reset()
      this.rangeBaseline = undefined
    }
  }

  private eventItem(event: Event): HTMLElement | undefined {
    const target = event.target
    if (!(target instanceof Element) || target.closest('[data-collection]') !== this.root) return
    const item = target.closest<HTMLElement>('[data-collection-item]')
    if (!item || this.nodes.get(item.dataset.key!) !== item) return
    const interactive = target.closest('button, input, select, textarea, a[href], [contenteditable="true"]')
    return interactive && interactive !== item ? undefined : item
  }

  private notify(next: string[] | undefined) {
    this.paintSelection()
    if (next) this.options.onSelectionChange?.(next)
  }

  private activate(node: HTMLElement, range = false) {
    const key = node.dataset.key!
    if (this.state.isDisabled(key)) return
    if (range && this.anchor !== undefined) {
      this.rangeBaseline ??= this.state.selectedKeys
      this.notify(this.state.selectRange(this.anchor, key, this.rangeBaseline))
    } else {
      this.notify(this.state.toggle(key))
      this.anchor = key
      this.rangeBaseline = undefined
    }
    node.dispatchEvent(new CustomEvent('collectionaction', { detail: { key } }))
    this.options.onAction?.(key)
    if (this.kind === 'menu' && this.options.closeOnSelect !== false) this.options.onClose?.('select')
  }

  click(event: MouseEvent) {
    const node = this.eventItem(event)
    if (!node || event.defaultPrevented) return
    if (this.state.isDisabled(node.dataset.key!)) { event.preventDefault(); return }
    this.typeahead.reset()
    this.focus(node.dataset.key)
    this.activate(node, event.shiftKey)
  }

  keydown(event: KeyboardEvent) {
    const node = this.eventItem(event)
    if (!node || event.defaultPrevented || event.isComposing || this.options.disabled) return
    const key = node.dataset.key!
    if (event.key === 'Escape' && this.kind === 'menu') {
      event.preventDefault(); this.typeahead.reset(); this.options.onClose?.('escape'); return
    }
    if (event.key === 'Tab') { this.typeahead.reset(); if (this.kind === 'menu') this.options.onClose?.('tab'); return }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a' && this.state.mode === 'multiple') {
      event.preventDefault(); this.rangeBaseline = undefined; this.notify(this.state.toggleAll()); return
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault(); this.typeahead.reset(); if (!event.repeat) this.activate(node, event.shiftKey); return
    }
    const keys = this.candidateKeys
    const step = this.options.orientation === 'horizontal'
      ? inlineArrowStep(event.key, this.root)
      : event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : undefined
    let next: string | undefined
    if (event.key === 'Home') {
      next = keys[0]
    } else if (event.key === 'End') {
      next = keys.at(-1)
    } else if (step) {
      const position = (this.candidateIndex.get(key) ?? -1) + step
      next = keys[this.options.loop === false ? Math.max(0, Math.min(position, keys.length - 1)) : (position + keys.length) % keys.length]
    } else if (event.key.length === 1) {
      next = this.typeahead.search(this.candidates(), key, event.key)
    }
    if (next === undefined) return
    event.preventDefault()
    if (event.key.length > 1) this.typeahead.reset()
    if (event.shiftKey && this.state.mode === 'multiple') {
      this.anchor ??= key
      this.rangeBaseline ??= this.state.selectedKeys
      this.notify(this.state.selectRange(this.anchor, next, this.rangeBaseline))
    } else this.rangeBaseline = undefined
    this.focus(next)
  }
}
