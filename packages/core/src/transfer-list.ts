import { mergeAriaIds } from './a11y.js'
import { Announcer } from './announcer.js'
import { liveStatusInterval } from './live-status.js'
import { CollectionTypeahead } from './collection.js'
import type { I18nContextValue } from './i18n/context.js'
import { alternateSearchText, foldSearchText } from './search-text.js'
import type { ValidationBehavior } from './types.js'

export interface TransferListItem {
  value: string
  label: string
  /** Second line, also found by the search. */
  description?: string
  /** Stays on its side: it cannot be selected or moved. */
  disabled?: boolean
}

export type TransferListSide = 'available' | 'chosen'

/** Every string the component adds. Replace them to translate the control. */
export interface TransferListLabels {
  /** Name of the field when the application supplies none. */
  field: string
  available: string
  chosen: string
  search: string
  selectAll: string
  /** Replaces `selectAll` while a search hides some items. */
  selectShown: string
  moveUp: string
  moveDown: string
  empty: string
  noResults: string
  required: string
  /** Name of a move button. */
  move: (destination: string) => string
  /** Visible count. `hidden` selected items do not match the current search. */
  count: (selected: number, total: number, hidden: number) => string
  /** Announced while searching. */
  results: (count: number) => string
  /** Announced after a move. `item` is set when a single item moved. */
  moved: (count: number, destination: string, item?: string) => string
  /** Announced after reordering, with the first moved item's new position from 1. */
  reordered: (count: number, position: number, total: number, item?: string) => string
}

export interface TransferListOptions {
  items: readonly TransferListItem[]
  /** Chosen values in order, owned by the parent. */
  value?: readonly string[]
  defaultValue?: readonly string[]
  /** Adds buttons and keys that change the order of the chosen items. */
  reorderable?: boolean
  /** Shows a search field above each list. Defaults to true. */
  searchable?: boolean
  labels?: Partial<TransferListLabels>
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
  locale?: string
  i18n?: I18nContextValue
}

export interface TransferListRow {
  id: string
  value: string
  label: string
  description: string | undefined
  selected: boolean
  disabled: boolean
  /** The row that keyboard commands apply to while the list has focus. */
  active: boolean
}

export interface TransferListPanel {
  side: TransferListSide
  titleId: string
  title: string
  countId: string
  count: string
  /** Visible hint inside the search field. */
  searchText: string
  searchLabel: string
  selectAllText: string
  selectAllLabel: string
  /** State of the select-all box, which covers only the shown items. */
  selectedShown: 'all' | 'some' | 'none'
  listId: string
  rows: TransferListRow[]
  /** Shown instead of rows. Empty while there are rows. */
  message: string
  activeId: string | undefined
  tabIndex: 0 | -1
  keyShortcuts: string | undefined
  describedBy: string
}

export type TransferListAction = 'add' | 'remove' | 'up' | 'down'

export interface TransferListActionView {
  action: TransferListAction
  label: string
  /** Nothing to act on. Rendered as `aria-disabled`, so a focused button keeps the focus. */
  inactive: boolean
}

/** Everything an adapter renders. DOM properties are applied by `TransferListController.update`. */
export interface TransferListView {
  available: TransferListPanel
  chosen: TransferListPanel
  /** Buttons between the lists. */
  moves: TransferListActionView[]
  /** Buttons that reorder the chosen list. Empty unless `reorderable`. */
  orders: TransferListActionView[]
  searchable: boolean
  value: string[]
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  /** Message for `setCustomValidity`. Empty when the field is valid or validation is ARIA-only. */
  customValidity: string
  /** Disabled or read-only: nothing can be selected or moved. */
  locked: boolean
}

export interface TransferListOutcome {
  message: string
  /** Where focus goes after a move. Reordering leaves it alone. */
  focus?: TransferListSide
}

interface PendingChange extends TransferListOutcome {
  value: string[]
  /** A move is accepted once these values are on their new side. The owner may store them in its own order. */
  moved?: { values: string[]; to: TransferListSide }
  active?: string
}

const plural = (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`

const defaultLabels: TransferListLabels = {
  field: 'Transfer list',
  available: 'Available',
  chosen: 'Chosen',
  search: 'Search',
  selectAll: 'Select all',
  selectShown: 'Select all shown',
  moveUp: 'Move up',
  moveDown: 'Move down',
  empty: 'No items',
  noResults: 'No matches',
  required: 'Choose at least one item.',
  move: destination => `Move selected to ${destination}`,
  count: (selected, total, hidden) => selected
    ? `${selected} of ${total} selected${hidden ? `, ${hidden} not shown` : ''}`
    : plural(total),
  results: count => count === 1 ? '1 match' : `${count} matches`,
  moved: (count, destination, item) => `${item ?? plural(count)} moved to ${destination}.`,
  reordered: (count, position, total, item) => `${item ?? plural(count)} moved to position ${position} of ${total}.`,
}

const other = (side: TransferListSide): TransferListSide => side === 'available' ? 'chosen' : 'available'
const sameValues = (first: readonly string[], second: readonly string[]) =>
  first.length === second.length && first.every((value, index) => value === second[index])

/** Selection, search, and chosen order shared by every adapter. */
export class TransferListState {
  /** True while the owning form has `novalidate`. */
  noValidate = false
  private options: TransferListOptions
  readonly id: string
  private items = new Map<string, TransferListItem>()
  private internalValue: string[]
  private readonly queries = { available: '', chosen: '' }
  private readonly selections = { available: new Set<string>(), chosen: new Set<string>() }
  private readonly active: Record<TransferListSide, string | undefined> = { available: undefined, chosen: undefined }
  private readonly typeaheads = { available: new CollectionTypeahead(), chosen: new CollectionTypeahead() }
  /** The last selected row, from which Shift extends. `extending` is true while one extension grows and shrinks. */
  private range: { side: TransferListSide; anchor: string; baseline: Set<string>; extending: boolean } | undefined
  private pending: PendingChange | undefined
  private touched = false

  constructor(id: string, options: TransferListOptions) {
    this.id = id
    this.options = options
    this.internalValue = [...new Set(options.defaultValue)]
    this.sync(options)
  }

  /** Chosen values in order. Values without an item are kept, because their items may load later. */
  get value(): string[] { return this.options.value === undefined ? [...this.internalValue] : [...new Set(this.options.value)] }

  private get locked() { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): TransferListLabels {
    const { i18n, labels } = this.options
    if (!i18n) return { ...defaultLabels, ...labels }
    const itemsText = (count: number) => i18n.t('transferList.items', { one: '{count} item', other: '{count} items' }, { count })
    return {
      field: labels?.field ?? i18n.t('transferList.field', defaultLabels.field),
      available: labels?.available ?? i18n.t('transferList.available', defaultLabels.available),
      chosen: labels?.chosen ?? i18n.t('transferList.chosen', defaultLabels.chosen),
      search: labels?.search ?? i18n.t('transferList.search', defaultLabels.search),
      selectAll: labels?.selectAll ?? i18n.t('transferList.selectAll', defaultLabels.selectAll),
      selectShown: labels?.selectShown ?? i18n.t('transferList.selectShown', defaultLabels.selectShown),
      moveUp: labels?.moveUp ?? i18n.t('transferList.moveUp', defaultLabels.moveUp),
      moveDown: labels?.moveDown ?? i18n.t('transferList.moveDown', defaultLabels.moveDown),
      empty: labels?.empty ?? i18n.t('transferList.empty', defaultLabels.empty),
      noResults: labels?.noResults ?? i18n.t('transferList.noResults', defaultLabels.noResults),
      required: labels?.required ?? i18n.t('transferList.required', defaultLabels.required),
      move: labels?.move ?? (destination => i18n.t('transferList.move', 'Move selected to {destination}', { destination })),
      count: labels?.count ?? ((selected, total, hidden) => (
        selected
          ? hidden
            ? i18n.t('transferList.selectedCountHidden', '{selected} of {total} selected, {hidden} not shown', { selected, total, hidden })
            : i18n.t('transferList.selectedCount', '{selected} of {total} selected', { selected, total })
          : itemsText(total)
      )),
      results: labels?.results ?? (count => i18n.t('transferList.results', { one: '1 match', other: '{count} matches' }, { count })),
      moved: labels?.moved ?? ((count, destination, item) => i18n.t('transferList.moved', '{item} moved to {destination}.', { item: item ?? itemsText(count), destination })),
      reordered: labels?.reordered ?? ((count, position, total, item) => i18n.t('transferList.reordered', '{item} moved to position {position} of {total}.', { item: item ?? itemsText(count), position, total })),
    }
  }

  sync(options: TransferListOptions): void {
    this.options = options
    this.items = new Map()
    for (const item of options.items) if (!this.items.has(item.value)) this.items.set(item.value, item)
    this.prune()
  }

  /** Replaces the uncontrolled value from code. */
  setValue(value: readonly string[]): void {
    this.internalValue = [...new Set(value)]
    // A change handler may write the requested value back before the change is announced.
    if (!this.accepted) this.pending = undefined
    this.prune()
  }

  reset(): void {
    this.setValue(this.options.defaultValue ?? [])
    this.pending = undefined
    for (const side of ['available', 'chosen'] as const) {
      this.queries[side] = ''
      this.selections[side].clear()
      this.active[side] = undefined
    }
    this.range = undefined
    this.touched = false
  }

  showValidation(): void { this.touched = true }

  query(side: TransferListSide): string { return this.queries[side] }

  /** Filters one list and returns the text to announce. The selection is kept. */
  search(side: TransferListSide, text: string): string {
    this.releaseFocus()
    this.queries[side] = text
    this.range = undefined
    return text.trim() ? this.labels.results(this.shown(side).length) : ''
  }

  /** Selects or clears one item, or everything between it and the previous one. */
  select(side: TransferListSide, value: string, extend = false): void {
    this.releaseFocus()
    this.active[side] = value
    if (this.locked) return
    if (extend && this.anchored(side)) {
      this.extendTo(side, value)
      return
    }
    const selection = this.selections[side]
    if (this.selectable(value) && !selection.delete(value)) selection.add(value)
    this.range = { side, anchor: value, baseline: new Set(selection), extending: false }
  }

  /** Selects every item the search shows, or clears them when all are selected. Hidden items keep their state. */
  toggleShown(side: TransferListSide): void {
    this.releaseFocus()
    this.range = undefined
    if (this.locked) return
    const selection = this.selections[side]
    const values = this.selectableShown(side)
    const clear = values.every(value => selection.has(value))
    for (const value of values) {
      if (clear) selection.delete(value)
      else selection.add(value)
    }
  }

  /** Moves the active row by an offset, or to the first or last row. */
  navigate(side: TransferListSide, target: number | 'first' | 'last', extend = false): void {
    this.releaseFocus()
    const rows = this.shown(side)
    if (!rows.length) return
    const from = this.activeValue(side, rows)!
    const index = rows.findIndex(item => item.value === from)
    const next = target === 'first' ? 0 : target === 'last' ? rows.length - 1 : Math.max(0, Math.min(index + target, rows.length - 1))
    const value = rows[next]!.value
    this.active[side] = value
    if (!extend) {
      if (this.range) this.range.extending = false
      return
    }
    if (this.locked) return
    if (!this.range?.extending || !this.anchored(side)) {
      this.range = { side, anchor: from, baseline: new Set(this.selections[side]), extending: true }
    }
    this.extendTo(side, value)
  }

  /** Moves the active row to the next label that starts with the typed characters. */
  type(side: TransferListSide, character: string): void {
    const rows = this.shown(side)
    const match = this.typeaheads[side].search(
      rows.map(item => ({ key: item.value, textValue: item.label })), this.activeValue(side, rows), character,
    )
    if (match === undefined) return
    this.releaseFocus()
    if (this.range) this.range.extending = false
    this.active[side] = match
  }

  /**
   * Moves the selected items of one list to the other, including those the search hides.
   * With `useActive` and no selection, moves the active row. Returns the requested value.
   */
  move(from: TransferListSide, useActive = false): string[] | undefined {
    this.releaseFocus()
    const targets = this.targets(from, useActive)
    if (!targets.length) return
    const moving = new Set(targets)
    const value = this.value
    const next = from === 'available' ? [...value, ...targets] : value.filter(item => !moving.has(item))

    const rows = this.shown(from)
    const start = rows.findIndex(item => moving.has(item.value))
    const remaining = rows.filter(item => !moving.has(item.value))
    const destination = other(from)
    // Stay in the list, next to the gap, so that several moves in a row need no travelling.
    const stay = remaining[Math.min(Math.max(start, 0), remaining.length - 1)]
    const labels = this.labels
    return this.request({
      value: next,
      moved: { values: targets, to: destination },
      focus: stay ? from : destination,
      active: stay ? stay.value : targets[0],
      message: labels.moved(targets.length, labels[destination], this.onlyLabel(targets)),
    })
  }

  /**
   * Moves the selected chosen items one place up or down among the shown items.
   * Items the search hides keep their exact places. Returns the requested value.
   */
  reorder(offset: -1 | 1, useActive = false): string[] | undefined {
    this.releaseFocus()
    const moved = this.reordered(offset, useActive)
    if (!moved) return
    const { value, targets } = moved
    const known = value.filter(item => this.items.has(item))
    return this.request({
      value,
      message: this.labels.reordered(targets.length, known.indexOf(targets[0]!) + 1, known.length, this.onlyLabel(targets)),
    })
  }

  /** The finished change, once a controlled owner has accepted it. Returns it only once. */
  takeOutcome(): TransferListOutcome | undefined {
    const pending = this.pending
    if (!pending || !this.accepted) return
    this.pending = undefined
    return pending
  }

  get view(): TransferListView {
    const { label, ariaLabel, ariaLabelledby, ariaDescribedby, description, errorMessage, required, reorderable, searchable } = this.options
    const labels = this.labels
    const value = this.value
    const chosenSet = new Set(value)
    const availableItems: TransferListItem[] = []
    for (const item of this.items.values()) if (!chosenSet.has(item.value)) availableItems.push(item)
    const chosenItems: TransferListItem[] = []
    for (const key of value) {
      const item = this.items.get(key)
      if (item) chosenItems.push(item)
    }
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const missing = required && !this.locked && !value.length ? labels.required : ''
    const error = errorMessage || (this.touched || behavior === 'aria' ? missing : '')
    const describedBy = mergeAriaIds(
      ariaDescribedby,
      description ? `${this.id}-description` : undefined,
      error ? `${this.id}-error` : undefined,
    )
    const usesLabel = !!label && !ariaLabel
    const available = this.panel('available', labels, '', availableItems)
    const chosen = this.panel('chosen', labels, error, chosenItems)
    return {
      available: available.panel,
      chosen: chosen.panel,
      moves: [
        { action: 'add', label: labels.move(labels.chosen), inactive: this.locked || available.selectedCount === 0 },
        { action: 'remove', label: labels.move(labels.available), inactive: this.locked || chosen.selectedCount === 0 },
      ],
      orders: reorderable ? [
        { action: 'up', label: labels.moveUp, inactive: !this.canReorder(-1, chosen.shown) },
        { action: 'down', label: labels.moveDown, inactive: !this.canReorder(1, chosen.shown) },
      ] : [],
      searchable: searchable !== false,
      value,
      groupLabel: ariaLabelledby || usesLabel ? undefined : ariaLabel || labels.field,
      groupLabelledby: ariaLabelledby || (usesLabel ? `${this.id}-label` : undefined),
      describedBy,
      error,
      customValidity: behavior === 'native' ? missing : '',
      locked: this.locked,
    }
  }

  private canReorder(offset: -1 | 1, shownChosen: readonly TransferListItem[]): boolean {
    if (!this.options.reorderable || this.locked || shownChosen.length < 2) return false
    const selected = this.selections.chosen
    if (!selected.size) return false
    if (offset < 0) {
      for (let i = 1; i < shownChosen.length; i++) {
        if (selected.has(shownChosen[i]!.value) && !selected.has(shownChosen[i - 1]!.value)) return true
      }
      return false
    }
    for (let i = 0; i < shownChosen.length - 1; i++) {
      if (selected.has(shownChosen[i]!.value) && !selected.has(shownChosen[i + 1]!.value)) return true
    }
    return false
  }

  private panel(
    side: TransferListSide,
    labels: TransferListLabels,
    error: string,
    items: readonly TransferListItem[],
  ): { panel: TransferListPanel; shown: TransferListItem[]; selectedCount: number } {
    const base = `${this.id}-${side}`
    const shown = this.shown(side, items)
    const selection = this.selections[side]
    const active = this.activeValue(side, shown)
    let selected = 0
    for (const item of items) if (selection.has(item.value)) selected++
    let selectedRows = 0
    let selectableShown = 0
    let activeId: string | undefined
    const rows: TransferListRow[] = new Array(shown.length)
    for (let i = 0; i < shown.length; i++) {
      const item = shown[i]!
      const id = `${base}-item-${encodeURIComponent(item.value)}`
      const isSelected = selection.has(item.value)
      const isActive = item.value === active
      if (isSelected) selectedRows++
      if (!item.disabled) selectableShown++
      if (isActive) activeId = id
      rows[i] = {
        id,
        value: item.value,
        label: item.label,
        description: item.description,
        selected: isSelected,
        disabled: !!(item.disabled || this.options.disabled),
        active: isActive,
      }
    }
    const selectAllText = shown.length < items.length ? labels.selectShown : labels.selectAll
    const title = labels[side]
    return {
      shown,
      selectedCount: selected,
      panel: {
        side,
        titleId: `${base}-title`,
        title,
        countId: `${base}-count`,
        count: labels.count(selected, items.length, selected - selectedRows),
        searchText: labels.search,
        searchLabel: `${labels.search}: ${title}`,
        selectAllText,
        selectAllLabel: `${selectAllText}: ${title}`,
        selectedShown: !selectedRows ? 'none' : selectedRows === selectableShown ? 'all' : 'some',
        listId: `${base}-list`,
        rows,
        message: rows.length ? '' : items.length ? labels.noResults : labels.empty,
        activeId,
        tabIndex: rows.length && !this.options.disabled ? 0 : -1,
        keyShortcuts: this.locked ? undefined
          : side === 'chosen' && this.options.reorderable ? 'Enter Alt+ArrowUp Alt+ArrowDown' : 'Enter',
        describedBy: mergeAriaIds(`${base}-count`, error ? `${this.id}-error` : undefined)!,
      },
    }
  }

  private onSide(side: TransferListSide): TransferListItem[] {
    const value = this.value
    if (side === 'chosen') {
      const result: TransferListItem[] = []
      for (const key of value) {
        const item = this.items.get(key)
        if (item) result.push(item)
      }
      return result
    }
    const chosen = new Set(value)
    const result: TransferListItem[] = []
    for (const item of this.items.values()) if (!chosen.has(item.value)) result.push(item)
    return result
  }

  private shown(side: TransferListSide, items: readonly TransferListItem[] = this.onSide(side)): TransferListItem[] {
    const all = () => Array.isArray(items) ? items as TransferListItem[] : [...items]
    const rawQuery = this.options.searchable === false ? '' : this.queries[side].trim()
    if (!rawQuery) return all()
    const locale = this.options.locale ?? this.options.i18n?.locale
    const query = foldSearchText(rawQuery, locale)
    if (!query) return all()
    const matching = (wanted: string): TransferListItem[] => {
      if (wanted.includes('\n')) {
        return items.filter(item => foldSearchText(`${item.label}\n${item.description ?? ''}`, locale).includes(wanted))
      }
      return items.filter(item => foldSearchText(item.label, locale).includes(wanted)
        || (item.description ? foldSearchText(item.description, locale).includes(wanted) : false))
    }
    const direct = matching(query)
    if (direct.length) return direct
    const alternate = alternateSearchText(rawQuery)
    return alternate ? matching(alternate) : direct
  }

  private selectable(value: string) {
    const item = this.items.get(value)
    return !!item && !item.disabled
  }

  private selectableShown(side: TransferListSide, shown = this.shown(side)): string[] {
    return shown.filter(item => !item.disabled).map(item => item.value)
  }

  /** The remembered row, or the first selected or first row when it is gone. */
  private activeValue(side: TransferListSide, shown: readonly TransferListItem[]): string | undefined {
    const remembered = this.active[side]
    if (remembered !== undefined && shown.some(item => item.value === remembered)) return remembered
    return (shown.find(item => this.selections[side].has(item.value)) ?? shown[0])?.value
  }

  private anchored(side: TransferListSide) {
    const { range } = this
    return range?.side === side && this.shown(side).some(item => item.value === range.anchor)
  }

  private extendTo(side: TransferListSide, value: string) {
    const range = this.range!
    // A new extension keeps everything selected before it.
    if (!range.extending) range.baseline = new Set(this.selections[side])
    range.extending = true
    const { anchor, baseline } = range
    const rows = this.shown(side)
    const ends = [rows.findIndex(item => item.value === anchor), rows.findIndex(item => item.value === value)]
    if (ends.includes(-1)) return
    const selection = this.selections[side]
    selection.clear()
    for (const key of baseline) selection.add(key)
    for (const item of rows.slice(Math.min(...ends), Math.max(...ends) + 1)) if (!item.disabled) selection.add(item.value)
  }

  /** Selected values in list order. */
  private targets(side: TransferListSide, useActive: boolean): string[] {
    if (this.locked) return []
    const selected = this.onSide(side).filter(item => this.selections[side].has(item.value)).map(item => item.value)
    return selected.length || !useActive ? selected : this.activeTarget(side)
  }

  private activeTarget(side: TransferListSide): string[] {
    if (this.locked) return []
    const active = this.activeValue(side, this.shown(side))
    return active !== undefined && this.selectable(active) ? [active] : []
  }

  private reordered(offset: -1 | 1, useActive: boolean): { value: string[]; targets: string[] } | undefined {
    if (!this.options.reorderable) return
    const order = this.shown('chosen').map(item => item.value)
    const visible = new Set(order)
    const selected = this.targets('chosen', false).filter(item => visible.has(item))
    const targets = selected.length || !useActive ? selected : this.activeTarget('chosen')
    if (!targets.length) return
    const moving = new Set(targets)
    // Walk away from the edge that items move towards, so a block keeps its order and stops at the edge.
    if (offset > 0) order.reverse()
    let changed = false
    for (let index = 1; index < order.length; index++) {
      if (!moving.has(order[index]!) || moving.has(order[index - 1]!)) continue
      ;[order[index - 1], order[index]] = [order[index]!, order[index - 1]!]
      changed = true
    }
    if (!changed) return
    if (offset > 0) order.reverse()
    let next = 0
    return { value: this.value.map(item => visible.has(item) ? order[next++]! : item), targets }
  }

  private onlyLabel(targets: readonly string[]) {
    return targets.length === 1 ? this.items.get(targets[0]!)?.label : undefined
  }

  private request(change: PendingChange): string[] {
    this.pending = change
    this.range = undefined
    if (this.options.value === undefined) {
      this.internalValue = change.value
      this.prune()
    }
    return [...change.value]
  }

  private get accepted(): boolean {
    const { pending } = this
    if (!pending) return false
    if (!pending.moved) return sameValues(pending.value, this.value)
    const { values, to } = pending.moved
    const chosen = new Set(this.value)
    return values.every(value => chosen.has(value) === (to === 'chosen'))
  }

  /** The user went on before the owner answered. A late answer is announced but does not move the focus. */
  private releaseFocus() {
    if (this.pending) this.pending = { ...this.pending, focus: undefined, active: undefined }
  }

  /** Forgets selected items that left their list or became disabled, so they do not return selected. */
  private prune() {
    const { pending } = this
    if (pending?.focus && this.accepted) this.active[pending.focus] = pending.active
    const chosen = new Set(this.value)
    for (const side of ['available', 'chosen'] as const) {
      for (const value of this.selections[side]) {
        if (!this.selectable(value) || chosen.has(value) !== (side === 'chosen')) this.selections[side].delete(value)
      }
    }
  }
}

export interface TransferListBinding {
  /** Name of the submitted fields, one for each chosen value. */
  name(): string | undefined
  /** Reports requested chosen values. Native form values are already up to date. */
  onValueChange(value: string[]): void
  /** Renders `state.view` again. The adapter calls `update` after every render. */
  render(): void
}

/** Connects the elements rendered inside `root` to the shared state: events, form values, focus, and announcements. */
export class TransferListController {
  private readonly events = new AbortController()
  /** The number of matches changes with every typed letter. */
  private readonly announcer = new Announcer({ minInterval: liveStatusInterval })
  private readonly resets = new Set<ReturnType<typeof setTimeout>>()
  private reveal: TransferListSide | undefined
  private preventScroll = false
  private pressing = false

  constructor(
    private readonly root: HTMLElement,
    private readonly state: TransferListState,
    private readonly binding: TransferListBinding,
  ) {
    const { signal } = this.events
    root.addEventListener('input', event => this.input(event), { signal })
    root.addEventListener('change', event => {
      const side = this.sideOf(event.target, '.transfer-list-select-all-input')
      if (side) this.act(() => state.toggleShown(side))
    }, { signal })
    root.addEventListener('click', event => this.click(event), { signal })
    root.addEventListener('keydown', event => this.keydown(event), { signal })
    // Pressing plain text in the field moves the focus to the page, but the user has not left.
    root.addEventListener('pointerdown', () => { this.pressing = true }, { capture: true, signal })
    for (const type of ['pointerup', 'pointercancel']) {
      document.addEventListener(type, () => { this.pressing = false }, { capture: true, signal })
    }
    root.addEventListener('focusout', event => {
      if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return
      queueMicrotask(() => {
        // Switching windows keeps the same active element.
        if (signal.aborted || this.pressing || root.contains(document.activeElement)) return
        this.act(() => state.showValidation())
      })
    }, { signal })
    // `invalid` does not bubble. The browser still focuses the control and shows its own message.
    root.addEventListener('invalid', () => this.act(() => state.showValidation()), { capture: true, signal })
    this.connectForm(root.closest('form'))
    this.update()
  }

  /** Call after every render. Applies live DOM state and finishes an accepted change. */
  update(): void {
    const view = this.applyControls()
    const outcome = this.state.takeOutcome()
    if (outcome) {
      this.announcer.announce(outcome.message, 'polite', { immediate: true })
      if (outcome.focus) {
        this.reveal = outcome.focus
        this.focusList(outcome.focus, view)
      }
    }
    const focused = this.sideOf(document.activeElement, '.transfer-list-items')
    if (focused && this.root.contains(document.activeElement) && !view[focused].rows.length) {
      // An empty list is hidden, which would drop the focus.
      this.reveal = other(focused)
      this.focusList(this.reveal, view)
    }
    if (!this.reveal) return
    const list = this.list(this.reveal)
    const row = list?.querySelector<HTMLElement>('[data-active="true"]')
    this.reveal = undefined
    if (list && row) scrollRowIntoView(list, row)
  }

  dispose(): void {
    this.events.abort()
    this.announcer.dispose()
    for (const task of this.resets) clearTimeout(task)
    this.resets.clear()
  }

  private act(change: () => string[] | undefined | void) {
    const value = change()
    this.applyControls()
    if (value) this.binding.onValueChange(value)
    this.binding.render()
  }

  private applyControls(): TransferListView {
    const view = this.state.view
    for (const panel of [view.available, view.chosen]) {
      const area = this.root.querySelector(`.transfer-list-panel[data-side="${panel.side}"]`)
      const search = area?.querySelector<HTMLInputElement>('.transfer-list-search')
      const query = this.state.query(panel.side)
      if (search && search.value !== query) search.value = query
      const box = area?.querySelector<HTMLInputElement>('.transfer-list-select-all-input')
      if (!box) continue
      box.checked = panel.selectedShown === 'all'
      box.indeterminate = panel.selectedShown === 'some'
      if (panel.side === 'chosen') continue
      box.setCustomValidity(view.customValidity)
      // The empty chosen list is hidden, so the control that takes the focus also names the error.
      if (view.error) {
        box.setAttribute('aria-invalid', 'true')
        box.setAttribute('aria-describedby', `${this.state.id}-error`)
      } else {
        box.removeAttribute('aria-invalid')
        box.removeAttribute('aria-describedby')
      }
    }
    const values = this.root.querySelector('.transfer-list-values')
    if (!values) return view
    const name = this.binding.name()
    const submitted = name && !this.root.hasAttribute('data-disabled') ? view.value : []
    const inputs = [...values.children] as HTMLInputElement[]
    if (inputs.length === submitted.length && inputs.every((input, index) => input.name === name && input.value === submitted[index])) return view
    values.replaceChildren(...submitted.map(value => {
      const input = document.createElement('input')
      input.type = 'hidden'
      input.name = name!
      input.value = value
      return input
    }))
    return view
  }

  private input(event: Event) {
    const side = this.sideOf(event.target, '.transfer-list-search')
    if (!side) return
    const text = (event.target as HTMLInputElement).value
    this.act(() => { this.announcer.announce(this.state.search(side, text)) })
  }

  private click(event: MouseEvent) {
    const target = event.target
    if (!(target instanceof Element)) return
    const action = target.closest<HTMLButtonElement>('button[data-transfer-action]')
    if (action) {
      if (action.disabled) return
      // A pointer user is looking at the button. On a phone the list may be off screen.
      this.preventScroll = event.detail > 0
      this.act(() => this.run(action.dataset.transferAction as TransferListAction))
      return
    }
    const row = target.closest<HTMLElement>('.transfer-list-item')
    const side = this.sideOf(row, '.transfer-list-item')
    if (row && side && !this.root.hasAttribute('data-disabled')) {
      this.act(() => this.state.select(side, row.dataset.value!, event.shiftKey))
    }
  }

  private run(action: TransferListAction) {
    if (action === 'add') return this.state.move('available')
    if (action === 'remove') return this.state.move('chosen')
    this.reveal = 'chosen'
    return this.state.reorder(action === 'up' ? -1 : 1)
  }

  private keydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing) return
    if (this.sideOf(event.target, '.transfer-list-search')) {
      // The field is a filter. Enter must not submit the form around it.
      if (event.key === 'Enter') event.preventDefault()
      return
    }
    const side = this.sideOf(event.target, '.transfer-list-items')
    if (!side || this.root.hasAttribute('data-disabled')) return
    const command = this.command(event, side)
    if (!command) return
    event.preventDefault()
    this.reveal = side
    this.preventScroll = false
    this.act(command)
  }

  private command(event: KeyboardEvent, side: TransferListSide): (() => string[] | undefined | void) | undefined {
    const { key, shiftKey } = event
    const { state } = this
    const vertical = key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : undefined
    if (event.altKey) {
      const plain = !shiftKey && !event.ctrlKey && !event.metaKey
      return plain && vertical && side === 'chosen' ? () => state.reorder(vertical, true) : undefined
    }
    if (event.ctrlKey || event.metaKey) return isSelectAll(event) ? () => state.toggleShown(side) : undefined
    if (vertical) return () => state.navigate(side, vertical, shiftKey)
    if (key === 'Home') return () => state.navigate(side, 'first', shiftKey)
    if (key === 'End') return () => state.navigate(side, 'last', shiftKey)
    if (key === ' ') {
      const active = this.list(side)?.querySelector<HTMLElement>('[data-active="true"]')?.dataset.value
      return () => { if (!event.repeat && active !== undefined) state.select(side, active, shiftKey) }
    }
    // Holding Enter must not empty the list.
    if (key === 'Enter') return () => event.repeat ? undefined : state.move(side, true)
    return key.length === 1 ? () => state.type(side, key) : undefined
  }

  private focusList(side: TransferListSide, view = this.state.view) {
    const { activeElement } = document
    // A slow owner may accept the change after the user has gone elsewhere.
    if (activeElement && activeElement !== document.body && !this.root.contains(activeElement)) return
    const panel = view[side]
    const target = panel.rows.length ? this.list(side)
      : this.root.querySelector<HTMLElement>(`.transfer-list-panel[data-side="${side}"] .transfer-list-search`)
    target?.focus({ preventScroll: this.preventScroll })
  }

  private list(side: TransferListSide) {
    return this.root.querySelector<HTMLElement>(`.transfer-list-panel[data-side="${side}"] .transfer-list-items`)
  }

  private sideOf(target: EventTarget | null, selector: string): TransferListSide | undefined {
    if (!(target instanceof Element) || !target.matches(selector)) return
    return target.closest<HTMLElement>('.transfer-list-panel')?.dataset.side as TransferListSide | undefined
  }

  private connectForm(form: HTMLFormElement | null) {
    if (!form) return
    const { signal } = this.events
    form.addEventListener('reset', event => {
      // Wait for later listeners, which may cancel, and for the browser's own reset.
      const task = setTimeout(() => {
        this.resets.delete(task)
        if (!event.defaultPrevented) this.act(() => this.state.reset())
      }, 0)
      this.resets.add(task)
    }, { signal })
    const readNoValidate = () => {
      if (this.state.noValidate === form.noValidate) return
      this.act(() => { this.state.noValidate = form.noValidate })
    }
    const observer = new MutationObserver(readNoValidate)
    observer.observe(form, { attributes: true, attributeFilter: ['novalidate'] })
    signal.addEventListener('abort', () => observer.disconnect(), { once: true })
    readNoValidate()
  }
}

/** Ukrainian and other non-Latin layouts report their own letter, so use the physical key there. */
function isSelectAll({ key, code }: KeyboardEvent) {
  return key.toLowerCase() === 'a' || (key.length === 1 && key.charCodeAt(0) > 127 && code === 'KeyA')
}

/** Scrolls only the list. `scrollIntoView` would also move the page. */
function scrollRowIntoView(list: HTMLElement, row: HTMLElement) {
  const area = list.getBoundingClientRect()
  const box = row.getBoundingClientRect()
  if (box.top < area.top) list.scrollTop -= area.top - box.top
  else if (box.bottom > area.bottom) list.scrollTop += box.bottom - area.bottom
}
