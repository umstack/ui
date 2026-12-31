import { LiveStatus } from './live-status.js'
import { mergeAriaIds } from './a11y.js'
import type { I18nContextValue } from './i18n/context.js'
import { alternateSearchWords, foldSearchText } from './search-text.js'
import { TreeController, TreeState } from './tree.js'
import type { TreeItem, TreeNode, TreeOptions, TreeRow } from './tree.js'
import type { SelectionMode, ValidationBehavior } from './types.js'

/** Every string the component adds. Replace them to translate the control. */
export interface TreeSelectLabels {
  /** Name of the field when the application supplies none. */
  field: string
  placeholder: string
  search: string
  clear: string
  /** Announced while searching, for example "3 matches". */
  matches: (count: number) => string
  noMatches: string
  empty: string
  loading: string
  loaded: string
  loadError: string
  required: string
}

export interface TreeSelectOptions {
  items?: readonly TreeItem[]
  selectionMode?: SelectionMode
  /** With several choices, ticks each item on its own instead of a parent together with everything inside it. */
  independentSelection?: boolean
  selectedKeys?: Iterable<string>
  defaultSelectedKeys?: Iterable<string>
  /** Names for selected values whose branch is not loaded yet. */
  valueLabels?: Readonly<Record<string, string>>
  defaultExpandedKeys?: Iterable<string>
  disabledKeys?: Iterable<string>
  loadChildren?: TreeOptions['loadChildren']
  /** Adds a search field that covers the loaded items. */
  searchable?: boolean
  clearable?: boolean
  labels?: Partial<TreeSelectLabels>
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  label?: string
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  placeholder?: string
  description?: string
  errorMessage?: string
  validationBehavior?: ValidationBehavior
  locale?: string
  i18n?: I18nContextValue
}

/** Everything an adapter renders. `TreeSelectController.paint` fills the native select. */
export interface TreeSelectView {
  open: boolean
  /** Names of the chosen items, or the placeholder. */
  text: string
  empty: boolean
  /** Submitted values. */
  selectedKeys: string[]
  multiple: boolean
  /** Rows of the open popup. Empty while it is closed. */
  rows: readonly TreeRow[]
  emptyText: string
  announcement: string
  searchStatus: string
  labels: TreeSelectLabels
  /** Accessible name of the trigger, the popup, and its tree. One of the two is always set. */
  ariaLabel: string | undefined
  ariaLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  behavior: ValidationBehavior
  /** Neither disabled nor read-only fields open. */
  locked: boolean
  /** Whether the native select takes part in browser validation. */
  required: boolean
  showClear: boolean
}

const defaultLabels: TreeSelectLabels = {
  field: 'Items',
  placeholder: 'Choose…',
  search: 'Search',
  clear: 'Clear selection',
  matches: count => count === 1 ? '1 match' : `${count} matches`,
  noMatches: 'No matches',
  empty: 'No items',
  loading: 'Loading…',
  loaded: 'Loaded',
  loadError: 'Could not load items. Try again',
  required: 'Choose an item.',
}

type Check = boolean | 'mixed'

/**
 * A tree whose value is a list of choices. With several choices, a chosen parent stands for everything inside it,
 * so the value holds the highest fully ticked items and stays correct for branches that are not loaded.
 */
class ChoiceTree extends TreeState {
  controlled: readonly string[] | undefined
  current: readonly string[] = []
  independent = false
  value: string[] = []
  private checks = new Map<string, Check>()
  private markedRows: readonly TreeRow[] | undefined
  private disabledKeySet: ReadonlySet<string> | undefined

  private get cascading() { return this.mode === 'multiple' && !this.independent }

  protected override refresh() {
    const disabledKeys = this.options.disabledKeys
    this.disabledKeySet = disabledKeys ? new Set(disabledKeys) : undefined
    super.refresh()
  }

  labelOf(value: string) { return this.nodes.get(value)?.item.label }

  /** Open the branches around the first choice, so that it is visible. */
  reveal() {
    const first = this.value[0]
    if (first !== undefined) this.setExpandedKeys([...this.expandedKeys, ...this.ancestors(first)])
  }

  protected override chosenKeys(): string[] {
    const given = new Set(this.controlled ?? this.current)
    const { checks, value } = this.resolve(given)
    this.checks = checks
    this.value = this.mode === 'single' ? value.slice(0, 1) : value
    if (!this.cascading) return this.value
    const result = [...value]
    for (const [key, check] of checks) if (check === true) result.push(key)
    return result
  }

  /** A disabled branch keeps its state as a whole when a parent is ticked. */
  protected override isItemDisabled(node: TreeNode): boolean {
    if (super.isItemDisabled(node)) return true
    if (!this.cascading) return false
    const disabledKeys = this.disabledKeySet
    let parent = node.parent
    while (parent !== undefined) {
      if (disabledKeys?.has(parent)) return true
      const ancestor = this.nodes.get(parent)
      if (!ancestor) break
      if (ancestor.item.disabled) return true
      parent = ancestor.parent
    }
    return false
  }

  private resolve(given: ReadonlySet<string>): { checks: Map<string, Check>; value: string[] } {
    if (!this.cascading) {
      const checks = new Map<string, Check>()
      for (const key of given) checks.set(key, true)
      return { checks, value: [...given] }
    }
    const checks = new Map<string, Check>()
    const visit = (key: string, inherited: boolean): Check => {
      const on = inherited || given.has(key)
      const inside = this.nodes.get(key)!.branch.map(child => visit(child, on))
      const check = !inside.length ? on
        : inside.every(child => child === true) ? true
          : inside.some(Boolean) ? 'mixed' : false
      checks.set(key, check)
      return check
    }
    const value: string[] = []
    const collect = (key: string) => {
      if (checks.get(key) === true) value.push(key)
      else this.nodes.get(key)!.branch.forEach(collect)
    }
    for (const [key, { parent }] of this.nodes) {
      if (parent !== undefined) continue
      visit(key, false)
      collect(key)
    }
    // Not loaded yet, so its place in the tree is unknown.
    for (const key of given) if (!this.nodes.has(key)) value.push(key)
    return { checks, value }
  }

  /** The parts of an item that one press may change. */
  private members(key: string): string[] {
    const node = this.nodes.get(key)
    if (!node || this.collection.isDisabled(key)) return []
    return this.cascading && node.branch.length ? node.branch.flatMap(child => this.members(child)) : [key]
  }

  private leaves(checks: ReadonlyMap<string, Check>): string[] {
    const result: string[] = []
    for (const [key, check] of checks) {
      if (check === true && !this.nodes.get(key)?.branch.length) result.push(key)
    }
    return result
  }

  private propose(given: Iterable<string>): string[] | undefined {
    const { value } = this.resolve(new Set(given))
    if (value.length === this.value.length && value.every((key, index) => key === this.value[index])) return
    if (this.controlled === undefined) this.current = value
    this.refresh()
    return value
  }

  private unknown() { return this.value.filter(key => !this.nodes.has(key)) }

  private toggle(keys: Iterable<string>): string[] | undefined {
    const members = [...keys].flatMap(key => this.members(key))
    if (!members.length) return
    const next = new Set(this.cascading ? [...this.leaves(this.checks), ...this.unknown()] : this.value)
    const on = !members.every(key => next.has(key))
    for (const key of members) if (on) next.add(key); else next.delete(key)
    return this.propose(next)
  }

  override toggleSelected(key: string) {
    if (this.mode === 'multiple') return this.toggle([key])
    return this.members(key).length ? this.propose([key]) : undefined
  }

  override selectRange(from: string, to: string, baseline: Iterable<string>) {
    const keys = [...this.visibleValues()]
    const ends = [keys.indexOf(from), keys.indexOf(to)]
    if (this.mode !== 'multiple' || ends.includes(-1)) return
    const range = keys.slice(Math.min(...ends), Math.max(...ends) + 1).flatMap(key => this.members(key))
    const given = new Set(baseline)
    const before = this.cascading ? [...this.leaves(this.resolve(given).checks), ...this.unknown()] : given
    return this.propose([...before, ...range])
  }

  /** Visible items, or only the ones that were found while searching. */
  override toggleAll() {
    if (this.mode !== 'multiple') return
    return this.toggle(this.filtered ? this.matchedKeys : [...this.visibleValues()])
  }

  /** Disabled choices stay when several are possible. */
  clear(): string[] | undefined {
    if (this.mode === 'single') return this.propose([])
    const chosen = this.cascading ? this.leaves(this.checks) : this.value
    return this.propose(chosen.filter(key => this.nodes.has(key) && this.collection.isDisabled(key)))
  }

  /** With several choices, rows are checkboxes: a parent can be partly ticked, which selection cannot express. */
  override get rows(): TreeRow[] {
    const rows = super.rows
    if (rows === this.markedRows || this.mode !== 'multiple') return rows
    this.markedRows = rows
    for (const { kind, item, attributes } of rows) {
      if (kind !== 'item') continue
      attributes['aria-checked'] = String(this.checks.get(item.value) ?? false)
      attributes['aria-selected'] = attributes['data-selected'] = undefined
    }
    return rows
  }
}

/** Value, popup, search, and validation shared by every adapter. */
export class TreeSelectState {
  /** True while the owning form has `novalidate`. */
  noValidate = false
  /** Set by the controller. */
  onSelectionChange: ((keys: string[]) => void) | undefined
  onChoose: (() => void) | undefined
  readonly tree = new ChoiceTree()
  private options: TreeSelectOptions
  private open = false
  private query = ''
  /** The newest number of matches, which `view.searchStatus` may still hold back. */
  searchStatus = ''
  readonly live = new LiveStatus()
  private touched = false

  constructor(private readonly id: string, options: TreeSelectOptions = {}) {
    this.options = options
    this.tree.current = [...options.defaultSelectedKeys ?? []]
    this.tree.setExpandedKeys(options.defaultExpandedKeys ?? [])
    this.sync(options)
  }

  get locked() { return Boolean(this.options.disabled || this.options.readOnly) }
  get multiple() { return this.options.selectionMode === 'multiple' }
  get selectedKeys(): string[] { return [...this.tree.value] }
  private get labels(): TreeSelectLabels {
    const { i18n, labels } = this.options
    if (!i18n) return { ...defaultLabels, ...labels }
    return {
      field: labels?.field ?? i18n.t('treeSelect.field', defaultLabels.field),
      placeholder: labels?.placeholder ?? i18n.t('treeSelect.placeholder', defaultLabels.placeholder),
      search: labels?.search ?? i18n.t('treeSelect.search', defaultLabels.search),
      clear: labels?.clear ?? i18n.t('treeSelect.clear', defaultLabels.clear),
      matches: labels?.matches ?? (count => i18n.t('treeSelect.matches', { one: '1 match', other: '{count} matches' }, { count })),
      noMatches: labels?.noMatches ?? i18n.t('treeSelect.noMatches', defaultLabels.noMatches),
      empty: labels?.empty ?? i18n.t('treeSelect.empty', defaultLabels.empty),
      loading: labels?.loading ?? i18n.t('treeSelect.loading', defaultLabels.loading),
      loaded: labels?.loaded ?? i18n.t('treeSelect.loaded', defaultLabels.loaded),
      loadError: labels?.loadError ?? i18n.t('treeSelect.loadError', defaultLabels.loadError),
      required: labels?.required ?? i18n.t('treeSelect.required', defaultLabels.required),
    }
  }

  /** Accept the owner's current options. Starts no work, so it is safe while rendering. */
  sync(options: TreeSelectOptions): void {
    this.options = options
    const labels = this.labels
    this.tree.independent = Boolean(options.independentSelection)
    this.tree.controlled = options.selectedKeys && [...options.selectedKeys]
    this.tree.sync({
      items: options.items,
      selectionMode: options.selectionMode ?? 'single',
      disabledKeys: options.disabledKeys,
      disabled: options.disabled,
      loadChildren: options.loadChildren,
      loadingContent: labels.loading,
      loadedContent: labels.loaded,
      errorContent: labels.loadError,
      emptyContent: this.query ? labels.noMatches : labels.empty,
      onSelectionChange: keys => this.onSelectionChange?.(keys),
      onAction: () => this.onChoose?.(),
    })
  }

  /** Replaces the uncontrolled selection from code. */
  setSelectedKeys(keys: Iterable<string>): void {
    this.tree.current = [...keys]
    this.sync(this.options)
  }

  setOpen(open: boolean): void {
    if (this.open === open) return
    this.open = open
    this.search('')
    if (open) this.tree.reveal()
  }

  search(query: string): void {
    this.query = query.trim()
    const locale = this.options.locale ?? this.options.i18n?.locale
    const words = foldSearchText(this.query, locale).split(/\s+/).filter(Boolean)
    this.sync(this.options)
    const filter = (wanted: readonly (readonly string[])[]) => this.tree.setFilter(({ label, textValue }) => {
      const text = foldSearchText(`${label} ${textValue ?? ''}`, locale)
      return wanted.every(spellings => spellings.some(word => text.includes(word)))
    })
    if (words.length) filter(words.map(word => [word]))
    else this.tree.setFilter(undefined)
    if (words.length && !this.tree.matchedKeys.length) {
      const alternate = alternateSearchWords(this.query)
      if (alternate) filter(alternate)
    }
    // The tree itself announces that nothing is left.
    const count = this.tree.matchedKeys.length
    this.searchStatus = count ? this.labels.matches(count) : ''
  }

  clear(): string[] | undefined { return this.locked ? undefined : this.tree.clear() }
  showValidation(): void { this.touched = true }

  reset(): void {
    this.touched = false
    this.setSelectedKeys(this.options.defaultSelectedKeys ?? [])
  }

  get view(): TreeSelectView {
    const { label, ariaLabel, ariaLabelledby, ariaDescribedby, description, errorMessage, placeholder, valueLabels, clearable } = this.options
    const { tree, labels, selectedKeys, locked } = this
    const empty = !selectedKeys.length
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const required = Boolean(this.options.required) && !locked
    const error = errorMessage || (required && empty && (this.touched || behavior === 'aria') ? labels.required : '')
    const labelledby = ariaLabelledby || (label && !ariaLabel ? `${this.id}-label` : undefined)
    return {
      open: this.open,
      text: selectedKeys.map(key => tree.labelOf(key) ?? valueLabels?.[key] ?? key).join(', ') || placeholder || labels.placeholder,
      empty,
      selectedKeys,
      multiple: this.multiple,
      rows: this.open ? tree.rows : [],
      emptyText: tree.emptyText,
      announcement: tree.announcement,
      searchStatus: this.live.text(this.searchStatus),
      labels,
      ariaLabel: labelledby ? undefined : ariaLabel || labels.field,
      ariaLabelledby: labelledby,
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      behavior,
      locked,
      required: required && behavior === 'native',
      showClear: Boolean(clearable) && !empty && !locked,
    }
  }
}

export interface TreeSelectBinding {
  /** Reports a requested selection. The native form value is already up to date. */
  onSelectionChange(keys: string[]): void
  /** Renders `state.view` again. Call `paint` afterwards. */
  render(): void
  /** The form was reset, and the default selection applies again unless the owner supplies one. */
  onReset?(): void
}

/** Connects the popup, the tree, and the form to the elements rendered inside `root`. */
export class TreeSelectController {
  private tree: TreeController | undefined
  private signal: AbortSignal | undefined
  private focusPending = false

  constructor(private readonly root: HTMLElement, readonly state: TreeSelectState, private readonly binding: TreeSelectBinding) {}

  private part<T extends HTMLElement = HTMLElement>(name: string) { return this.root.querySelector<T>(`.tree-select-${name}`) }
  private get trigger() { return this.part<HTMLButtonElement>('trigger')! }
  private get popup() { return this.part('popover')! }

  connect(signal: AbortSignal): void {
    if (signal.aborted) return
    this.signal = signal
    const { root, state, popup } = this
    state.onSelectionChange = keys => this.binding.onSelectionChange(keys)
    state.onChoose = () => { if (!state.multiple) this.close() }
    state.live.release = () => this.update()
    this.tree = new TreeController(state.tree, root.querySelector<HTMLElement>('.tree-view-items')!, () => this.update())
    this.tree.connect(signal)

    popup.addEventListener('beforetoggle', event => {
      if (event.target !== popup || (event as ToggleEvent).newState !== 'open') return
      state.setOpen(true)
      this.update()
    }, { signal })
    // Rows leave only after the browser has returned focus from them to the trigger.
    popup.addEventListener('toggle', event => {
      if (event.target !== popup) return
      const open = (event as ToggleEvent).newState === 'open'
      state.setOpen(open)
      this.focusPending = open
      const search = this.part<HTMLInputElement>('search')
      if (search && !open) search.value = ''
      this.update()
      this.paint()
    }, { signal })
    root.addEventListener('input', event => {
      if (event.target !== this.part('search')) return
      event.stopPropagation()
      state.search((event.target as HTMLInputElement).value)
      this.update()
    }, { signal })
    // The search field is not part of the form value, so its edits stay inside.
    root.addEventListener('change', event => { if (event.target === this.part('search')) event.stopPropagation() }, { signal })
    root.addEventListener('keydown', event => this.keydown(event), { signal })
    root.addEventListener('click', event => {
      const target = event.target as Element
      if (target.closest('.tree-select-clear')) {
        const keys = state.clear()
        // The button disappears with the last choice.
        this.trigger.focus()
        this.update()
        if (keys) this.binding.onSelectionChange(keys)
      } else if (target.closest('.tree-select-label')) {
        // Like a native select, the label moves focus and does not open the list.
        event.preventDefault()
        this.trigger.focus()
      }
    }, { signal })
    root.addEventListener('focusin', event => {
      if (event.target === this.part('native')) this.trigger.focus()
    }, { signal })
    root.addEventListener('focusout', event => {
      if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return
      queueMicrotask(() => {
        if (signal.aborted || root.contains(document.activeElement)) return
        state.showValidation()
        this.update()
      })
    }, { signal })
    // `invalid` does not bubble.
    root.addEventListener('invalid', () => {
      state.showValidation()
      this.update()
    }, { capture: true, signal })
    signal.addEventListener('abort', () => {
      state.live.clear()
      state.setOpen(false)
    }, { once: true })
    this.connectForm(signal)
  }

  private connectForm(signal: AbortSignal) {
    const form = this.root.closest('form')
    if (!form) return
    form.addEventListener('reset', event => {
      // Wait for later listeners, which may cancel, and for the browser's own reset.
      setTimeout(() => {
        if (signal.aborted || event.defaultPrevented) return
        this.state.reset()
        this.binding.onReset?.()
        this.update()
      }, 0)
    }, { signal })
    const readNoValidate = () => {
      if (this.state.noValidate === form.noValidate) return
      this.state.noValidate = form.noValidate
      this.update()
    }
    const observer = new MutationObserver(readNoValidate)
    observer.observe(form, { attributes: true, attributeFilter: ['novalidate'] })
    signal.addEventListener('abort', () => observer.disconnect(), { once: true })
    readNoValidate()
  }

  private keydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing) return
    if (event.target === this.trigger) {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' || event.altKey && event.key === 'ArrowUp') return
      event.preventDefault()
      if (!this.state.locked && !this.state.view.open) this.trigger.click()
    } else if (event.target === this.part('search') && (event.key === 'ArrowDown' || event.key === 'Enter')) {
      // Enter must not submit the form around the field.
      event.preventDefault()
      this.tree?.focus()
    }
  }

  private close() {
    this.popup.hidePopover()
    this.trigger.focus()
  }

  private update() {
    this.syncNative()
    this.state.live.say(this.state.searchStatus)
    this.binding.render()
  }

  /** Call after every render, once the view is in the document. */
  paint(): void {
    if (!this.signal || this.signal.aborted) return
    this.syncNative()
    if (!this.state.view.open) return
    this.tree!.paint()
    if (!this.focusPending) return
    // On a touch screen the keyboard would cover the list, so the search field waits for a tap.
    const search = globalThis.matchMedia?.('(pointer: coarse)').matches ? null : this.part('search')
    if (search) search.focus()
    else if (this.state.tree.rows.length) this.tree!.focus()
    else this.popup.focus()
    this.focusPending = !this.popup.contains(document.activeElement)
  }

  /** A real select gives submission, `FormData`, and browser validation. It is hidden from everyone but the form. */
  private syncNative() {
    const select = this.part<HTMLSelectElement>('native')
    if (!select) return
    const { selectedKeys, multiple } = this.state
    if (select.multiple !== multiple) select.multiple = multiple
    const values = multiple ? selectedKeys : ['', ...selectedKeys]
    if (values.length !== select.options.length || values.some((value, index) => select.options[index]!.value !== value)) {
      select.replaceChildren(...values.map(value => {
        const option = select.ownerDocument.createElement('option')
        option.value = value
        return option
      }))
    }
    if (multiple) for (const option of select.options) option.selected = true
    else select.value = values.at(-1)!
  }
}
