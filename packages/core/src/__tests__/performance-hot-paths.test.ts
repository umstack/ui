import { afterEach, describe, expect, it, vi } from 'vitest'
import { CollectionState, CollectionTypeahead } from '../collection.js'
import { CommandPaletteState, commandMatches } from '../command-palette.js'
import type { CommandItem, CommandPaletteOptions } from '../command-palette.js'
import { compareTexts, compareWords } from '../text-diff.js'
import { TransferListState } from '../transfer-list.js'
import { TreeState } from '../tree.js'
import type { TreeItem } from '../tree.js'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('CommandPaletteState hot paths', () => {
  it('caches view() with scalar comparisons without calling JSON.stringify or rescoring', () => {
    const items: CommandItem[] = Array.from({ length: 200 }, (_, i) => ({
      value: `cmd-${i}`,
      label: `Command ${i}`,
      description: i % 2 === 0 ? `Runs action ${i}` : undefined,
      keywords: [`kw-${i}`],
    }))
    const options: CommandPaletteOptions = { items }
    const state = new CommandPaletteState('perf-cp')
    state.started = true
    state.query = 'command 142'

    const stringifySpy = vi.spyOn(JSON, 'stringify')
    const lowerSpy = vi.spyOn(String.prototype, 'toLocaleLowerCase')

    const first = state.view(options)
    expect(stringifySpy).not.toHaveBeenCalled()
    expect(first.total).toBe(1)
    expect(first.active?.item.value).toBe('cmd-142')

    lowerSpy.mockClear()
    for (let i = 0; i < 20; i++) {
      expect(state.view(options)).toBe(first)
    }
    expect(stringifySpy).not.toHaveBeenCalled()
    expect(lowerSpy).not.toHaveBeenCalled()

    // Scalar state changes invalidate the cache accurately.
    state.opened = true
    const afterOpen = state.view(options)
    expect(afterOpen).not.toBe(first)
    expect(afterOpen.open).toBe(true)

    state.query = 'command 99'
    const afterQuery = state.view(options)
    expect(afterQuery.active?.item.value).toBe('cmd-99')

    state.query = 'command'
    const many = state.view(options)
    expect(many.active?.item.value).toBe('cmd-0')
    state.activeValue = 'cmd-5'
    const moved = state.view(options)
    expect(moved.active?.item.value).toBe('cmd-5')
  })

  it('skips folding empty descriptions and keywords/descriptions when label already matches', () => {
    const items: CommandItem[] = [
      { value: 'hit', label: 'Theme settings', keywords: ['appearance', 'dark', 'colors'], description: 'Configure theme' },
      { value: 'miss-no-meta', label: 'Export PDF' },
      { value: 'miss-empty-desc', label: 'Import CSV', description: '' },
    ]
    const state = new CommandPaletteState('perf-fold')
    state.started = true
    state.query = 'theme'

    const lowerSpy = vi.spyOn(String.prototype, 'toLocaleLowerCase')
    const view = state.view({ items })

    // 1 query fold + 3 label folds = 4 total; zero keyword folds, zero description folds.
    expect(lowerSpy).toHaveBeenCalledTimes(4)
    expect(view.groups.flatMap(g => g.entries.map(e => e.item.value))).toEqual(['hit'])
  })

  it('preserves first-position and last-item deduplication semantics and multi-word scoring', () => {
    const items: CommandItem[] = [
      { value: 'a', label: 'Stale label' },
      { value: 'b', label: 'Theme', keywords: ['dark'] },
      { value: 'a', label: 'Updated theme', description: 'palette' },
      { value: 'c', label: 'Unrelated', description: 'dark theme palette' },
    ]
    const state = new CommandPaletteState('perf-dedup')
    state.started = true
    state.query = 'theme'

    // With custom filter, authored order keeps 'a' at index 0 using the last item's label.
    const customView = state.view({ items, filter: commandMatches })
    expect(customView.groups.flatMap(g => g.entries.map(e => [e.item.value, e.item.label]))).toEqual([
      ['a', 'Updated theme'],
      ['b', 'Theme'],
      ['c', 'Unrelated'],
    ])

    // Default scoring ranks start-of-label ('b') > word-start-in-label ('a') > description ('c').
    const defaultView = state.view({ items })
    expect(defaultView.groups.flatMap(g => g.entries.map(e => e.item.value))).toEqual(['b', 'a', 'c'])

    // Multi-word query across label + description works identically and short-circuits on missing first word.
    state.query = 'updated palette'
    const multiView = state.view({ items })
    expect(multiView.groups.flatMap(g => g.entries.map(e => e.item.value))).toEqual(['a'])
  })
})

describe('TreeState.setFilter hot paths', () => {
  function buildDeepTree(depth: number, leafCount: number): TreeItem[] {
    const leaves: TreeItem[] = Array.from({ length: leafCount }, (_, i) => ({
      value: `leaf-${i}`,
      label: `Match leaf ${i}`,
    }))
    let current: TreeItem[] = leaves
    for (let level = depth - 1; level >= 0; level--) {
      current = [{ value: `dir-${level}`, label: `Folder ${level}`, children: current }]
    }
    return current
  }

  it('refreshes once, builds rows once, and avoids repeated ancestor walks on deep matched trees', () => {
    const depth = 40
    const leafCount = 120
    const state = new TreeState({ items: buildDeepTree(depth, leafCount) })

    // Spy on protected refresh() and Map.prototype.get during setFilter to prove single refresh and bounded ancestor walk.
    const refreshSpy = vi.spyOn(state as unknown as { refresh(): void }, 'refresh')
    const createRowsSpy = vi.spyOn(state as unknown as { createRows(): unknown }, 'createRows')
    const ancestorsSpy = vi.spyOn(state as unknown as { ancestors(value: string): string[] }, 'ancestors')

    state.setFilter(item => item.value.startsWith('leaf-'))

    // Exactly 1 refresh during setFilter (previously 2) and 0 eager createRows before .rows is read!
    expect(refreshSpy).toHaveBeenCalledTimes(1)
    expect(createRowsSpy).toHaveBeenCalledTimes(0)
    // ancestors() called only once (for the first active match), NOT once per matched leaf (120 times).
    expect(ancestorsSpy).toHaveBeenCalledTimes(1)

    const rows = state.rows
    expect(createRowsSpy).toHaveBeenCalledTimes(1)
    expect(rows).toHaveLength(depth + leafCount)
    expect(state.activeRow?.key).toBe('item:leaf-0')
    expect(state.activeRow?.tabIndex).toBe(0)
    expect(state.expandedKeys).toHaveLength(depth)

    // Clearing the filter restores pre-filter expansion cleanly.
    state.setFilter(undefined)
    expect(state.expandedKeys).toEqual([])
    expect(state.rows).toHaveLength(1)
  })
})

describe('TransferListState.view hot paths', () => {
  it('folds each chosen item once per view read on reorderable filtered lists and preserves reorder edge states', () => {
    const items = Array.from({ length: 50 }, (_, i) => ({
      value: `item-${i}`,
      label: i < 25 ? `Alpha ${i}` : `Beta ${i}`,
      description: `Description ${i}`,
    }))
    const state = new TransferListState('tl-perf', {
      items,
      defaultValue: items.slice(0, 25).map(item => item.value),
      reorderable: true,
    })
    state.search('chosen', 'alpha')
    state.select('chosen', 'item-0')

    const lowerSpy = vi.spyOn(String.prototype, 'toLocaleLowerCase')
    const view = state.view

    // 1 query fold for chosen + 25 label folds (label matches so descriptions are skipped, and canReorder never re-folds!).
    expect(lowerSpy).toHaveBeenCalledTimes(26)
    expect(view.chosen.rows).toHaveLength(25)
    expect(view.moves.map(m => m.inactive)).toEqual([true, false])
    // item-0 is at the top: cannot move up, can move down.
    expect(view.orders.map(o => o.inactive)).toEqual([true, false])

    // Select middle item -> can move both up and down.
    state.select('chosen', 'item-0') // deselect
    state.select('chosen', 'item-12')
    expect(state.view.orders.map(o => o.inactive)).toEqual([false, false])

    // Select last item only -> can move up, cannot move down.
    state.select('chosen', 'item-12') // deselect
    state.select('chosen', 'item-24')
    expect(state.view.orders.map(o => o.inactive)).toEqual([false, true])

    // Select all -> neither up nor down is active.
    state.toggleShown('chosen')
    expect(state.view.orders.map(o => o.inactive)).toEqual([true, true])
  })
})

describe('CollectionTypeahead and CollectionState hot paths', () => {
  it('inspects each item at most once on a typeahead miss', () => {
    const items = Array.from({ length: 30 }, (_, i) => ({
      key: `k-${i}`,
      textValue: `Item ${i}`,
    }))
    const typeahead = new CollectionTypeahead()
    const lowerSpy = vi.spyOn(String.prototype, 'toLocaleLowerCase')

    // Multi-character miss: 1 call for 'x', 1 call for 'y', at most 30 item checks per search.
    expect(typeahead.search(items, 'k-0', 'x', 1000)).toBeUndefined()
    expect(lowerSpy).toHaveBeenCalledTimes(31)
    lowerSpy.mockClear()
    expect(typeahead.search(items, 'k-0', 'y', 1100)).toBeUndefined()
    expect(lowerSpy).toHaveBeenCalledTimes(31)
  })

  it('preserves toggle, selectRange, and toggleAll semantics without redundant selectedKeys recomputation', () => {
    const state = new CollectionState()
    const items = ['a', 'b', 'c', 'd'].map(key => ({ key, textValue: key.toUpperCase() }))
    state.update({ selectionMode: 'multiple', defaultSelectedKeys: ['a'] }, items)
    expect(state.toggle('b')).toEqual(['a', 'b'])
    expect(state.selectRange('b', 'd')).toEqual(['a', 'b', 'c', 'd'])
    expect(state.toggleAll()).toEqual([])
    expect(state.toggleAll()).toEqual(['a', 'b', 'c', 'd'])
  })
})

describe('text-diff ASCII normalization fast path', () => {
  it('skips String.prototype.normalize for pure ASCII text while preserving NFC equivalence for Unicode', () => {
    const normalizeSpy = vi.spyOn(String.prototype, 'normalize')
    const asciiBefore = Array.from({ length: 100 }, (_, i) => `const line_${i} = ${i};`).join('\n')
    const asciiAfter = Array.from({ length: 100 }, (_, i) => (i === 50 ? 'const line_50 = 999;' : `const line_${i} = ${i};`)).join('\n')

    const diff = compareTexts(asciiBefore, asciiAfter)
    expect(diff.status).toBe('compared')
    if (diff.status === 'compared') {
      expect(diff.changes).toBe(1)
      expect(diff.removed).toBe(1)
      expect(diff.added).toBe(1)
    }
    const wordDiff = compareWords('const line_50 = 50;', 'const line_50 = 999;')
    expect(wordDiff).toBeDefined()
    expect(normalizeSpy).not.toHaveBeenCalled()

    // Non-ASCII NFD vs NFC still normalizes and matches identically.
    const nfd = 'Київ\nїжак'.normalize('NFD')
    normalizeSpy.mockClear()
    const unicodeDiff = compareTexts('Київ\nїжак', nfd)
    expect(unicodeDiff.status).toBe('compared')
    if (unicodeDiff.status === 'compared') expect(unicodeDiff.changes).toBe(0)
    expect(normalizeSpy).toHaveBeenCalled()
  })
})
