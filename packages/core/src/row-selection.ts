export type SelectAllState = 'none' | 'some' | 'all'

export interface RowSelectionOptions<K extends string | number = string> {
  /** Ordered row keys currently displayed. Updating `keys` handles changing/filtered/sorted data. */
  keys: readonly K[]
  /** Rows that cannot be toggled, range-selected, or changed by select-all. */
  disabledKeys?: Iterable<K>
  /** Controlled selection. When set, internal state is not mutated; `onSelectionChange` reports requested changes. */
  selectedKeys?: Iterable<K>
  /** Initial uncontrolled selection. */
  defaultSelectedKeys?: Iterable<K>
  /**
   * When `false` (default), selected keys removed from `keys` are pruned automatically.
   * When `true`, keys hidden by filtering or pagination remain selected while `toggleAll` and `selectAllState`
   * apply to the currently visible `keys`.
   */
  preserveHiddenSelection?: boolean
  onSelectionChange?: (keys: K[]) => void
}

export interface RowSelectionSnapshot<K extends string | number = string> {
  readonly selectedKeys: readonly K[]
  readonly selectedSet: ReadonlySet<K>
  readonly selectedCount: number
  readonly selectAllState: SelectAllState
  readonly isAllSelected: boolean
  readonly isIndeterminate: boolean
  readonly anchor: K | undefined
}

function sameKeys<K>(a: ReadonlySet<K>, b: ReadonlySet<K>): boolean {
  if (a.size !== b.size) return false
  for (const key of a) {
    if (!b.has(key)) return false
  }
  return true
}

/**
 * Multi-row selection with Shift ranges, select-all/indeterminate state, disabled rows,
 * and safe behavior when underlying rows are added, removed, filtered, or reordered.
 */
export class RowSelection<K extends string | number = string> {
  private options: RowSelectionOptions<K>
  private orderedKeys: K[] = []
  private positions = new Map<K, number>()
  private disabled = new Set<K>()
  private internal = new Set<K>()
  private anchorKey: K | undefined
  private rangeAction: 'select' | 'deselect' = 'select'
  /** Selection before the current Shift range, and the selection that range produced. */
  private range: { baseline: ReadonlySet<K>; result: ReadonlySet<K> } | undefined
  private controlled: ReadonlySet<K> | undefined
  private listeners = new Set<(snapshot: RowSelectionSnapshot<K>) => void>()
  private cachedSnapshot: RowSelectionSnapshot<K> | undefined

  constructor(options: RowSelectionOptions<K>) {
    this.options = options
    if (options.defaultSelectedKeys) {
      this.internal = new Set(options.defaultSelectedKeys)
    }
    this.sync(options)
  }

  subscribe(listener: (snapshot: RowSelectionSnapshot<K>) => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /** Synchronize with updated options or changing row data. */
  sync(options: RowSelectionOptions<K>): void {
    this.options = options
    const nextOrdered: K[] = []
    const nextPositions = new Map<K, number>()
    for (const key of options.keys) {
      if (!nextPositions.has(key)) {
        nextPositions.set(key, nextOrdered.length)
        nextOrdered.push(key)
      }
    }
    this.orderedKeys = nextOrdered
    this.positions = nextPositions
    this.disabled = new Set(options.disabledKeys)
    this.controlled = options.selectedKeys === undefined ? undefined : new Set(options.selectedKeys)

    if (!options.preserveHiddenSelection && this.controlled === undefined) {
      for (const key of [...this.internal]) {
        if (!this.positions.has(key)) {
          this.internal.delete(key)
        }
      }
    }

    if (this.anchorKey !== undefined && !this.positions.has(this.anchorKey)) {
      this.anchorKey = undefined
      this.range = undefined
    }

    this.cachedSnapshot = undefined
  }

  get snapshot(): RowSelectionSnapshot<K> {
    if (this.cachedSnapshot) return this.cachedSnapshot
    const selectedSet = this.currentSet()
    const selectedKeys = this.orderSet(selectedSet)
    const selectable = this.orderedKeys.filter(key => !this.disabled.has(key))
    let selectedVisible = 0
    for (const key of selectable) {
      if (selectedSet.has(key)) selectedVisible++
    }
    const selectAllState: SelectAllState =
      selectable.length === 0 || selectedVisible === 0
        ? 'none'
        : selectedVisible === selectable.length
          ? 'all'
          : 'some'

    this.cachedSnapshot = {
      selectedKeys,
      selectedSet,
      selectedCount: selectedKeys.length,
      selectAllState,
      isAllSelected: selectAllState === 'all',
      isIndeterminate: selectAllState === 'some',
      anchor: this.anchorKey,
    }
    return this.cachedSnapshot
  }

  isSelected(key: K): boolean {
    return this.snapshot.selectedSet.has(key)
  }

  isDisabled(key: K): boolean {
    return this.disabled.has(key)
  }

  /** Toggle a single row, or extend/shrink a Shift range from the last anchor row. */
  toggle(key: K, options?: { shiftKey?: boolean }): K[] {
    if (!this.positions.has(key) || this.disabled.has(key)) {
      return [...this.snapshot.selectedKeys]
    }
    if (options?.shiftKey && this.anchorKey !== undefined && this.positions.has(this.anchorKey)) {
      // The next Shift+click replaces the previous range, unless the selection changed in another way since.
      const current = this.currentSet()
      const baseline = this.range && sameKeys(this.range.result, current) ? this.range.baseline : current
      return this.applyRange(this.anchorKey, key, baseline, this.rangeAction)
    }

    const next = this.currentSet()
    const willSelect = !next.has(key)
    if (willSelect) next.add(key)
    else next.delete(key)

    this.anchorKey = key
    this.rangeAction = willSelect ? 'select' : 'deselect'
    this.range = undefined
    return this.commit(next)
  }

  /** Explicitly select all enabled rows between `from` and `to` (inclusive) in current `keys` order. */
  selectRange(from: K, to: K): K[] {
    if (!this.positions.has(from) || !this.positions.has(to)) {
      return [...this.snapshot.selectedKeys]
    }
    this.anchorKey = from
    this.rangeAction = 'select'
    return this.applyRange(from, to, this.currentSet(), 'select')
  }

  /** Select all enabled visible rows, or clear them when all enabled visible rows are already selected. */
  toggleAll(): K[] {
    const selectable = this.orderedKeys.filter(key => !this.disabled.has(key))
    if (selectable.length === 0) return [...this.snapshot.selectedKeys]
    const next = this.currentSet()
    const clear = selectable.every(key => next.has(key))
    for (const key of selectable) {
      if (clear) next.delete(key)
      else next.add(key)
    }
    this.range = undefined
    return this.commit(next)
  }

  /** Select all enabled visible rows. */
  selectAll(): K[] {
    const next = this.currentSet()
    for (const key of this.orderedKeys) {
      if (!this.disabled.has(key)) next.add(key)
    }
    this.range = undefined
    return this.commit(next)
  }

  /** Clear all selected rows (preserving disabled rows if they were pre-selected). */
  clear(): K[] {
    const next = new Set<K>()
    for (const key of this.currentSet()) {
      if (this.disabled.has(key)) next.add(key)
    }
    this.anchorKey = undefined
    this.range = undefined
    return this.commit(next)
  }

  /** Replace the selection explicitly. */
  setSelectedKeys(keys: Iterable<K>): K[] {
    const next = new Set<K>()
    for (const key of keys) {
      if (this.options.preserveHiddenSelection || this.positions.has(key)) {
        next.add(key)
      }
    }
    this.range = undefined
    return this.commit(next)
  }

  private applyRange(from: K, to: K, baseline: ReadonlySet<K>, action: 'select' | 'deselect'): K[] {
    const start = this.positions.get(from)
    const end = this.positions.get(to)
    if (start === undefined || end === undefined) return [...this.snapshot.selectedKeys]

    const next = new Set<K>(baseline)
    const low = Math.min(start, end)
    const high = Math.max(start, end)
    for (let i = low; i <= high; i++) {
      const rowKey = this.orderedKeys[i]!
      if (this.disabled.has(rowKey)) continue
      if (action === 'select') next.add(rowKey)
      else next.delete(rowKey)
    }
    // A row may have become disabled after the first click of this range: it keeps what it has now.
    const current = this.currentSet()
    for (const key of this.disabled) {
      if (current.has(key)) next.add(key)
      else next.delete(key)
    }
    this.range = { baseline, result: next }
    return this.commit(next)
  }

  private currentSet(): Set<K> {
    const source = this.controlled ?? this.internal
    const result = new Set<K>()
    for (const key of source) {
      if (this.options.preserveHiddenSelection || this.positions.has(key)) {
        result.add(key)
      }
    }
    return result
  }

  private orderSet(set: ReadonlySet<K>): K[] {
    const ordered: K[] = []
    for (const key of this.orderedKeys) {
      if (set.has(key)) ordered.push(key)
    }
    if (this.options.preserveHiddenSelection) {
      for (const key of set) {
        if (!this.positions.has(key)) ordered.push(key)
      }
    }
    return ordered
  }

  private commit(next: Set<K>): K[] {
    const previous = this.snapshot.selectedKeys
    const ordered = this.orderSet(next)
    const unchanged = previous.length === ordered.length && previous.every((key, i) => key === ordered[i])
    this.cachedSnapshot = undefined
    if (unchanged) return ordered

    if (this.controlled === undefined) {
      this.internal = next
      const snap = this.snapshot
      for (const listener of [...this.listeners]) listener(snap)
    }
    this.options.onSelectionChange?.(ordered)
    return ordered
  }
}
