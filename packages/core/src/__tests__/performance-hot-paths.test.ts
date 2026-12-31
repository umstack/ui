import { afterEach, describe, expect, it, vi } from 'vitest'
import { mergeAriaIds } from '../a11y.js'
import { AutocompleteState } from '../autocomplete.js'
import { ChatMessageListController } from '../chat-message.js'
import { CollectionState, CollectionTypeahead } from '../collection.js'
import { CommandPaletteState, commandMatches } from '../command-palette.js'
import type { CommandItem, CommandPaletteOptions } from '../command-palette.js'
import { FileViewerController, fileViewerKind } from '../file-viewer.js'
import { observeInteractOutside } from '../interact-outside.js'
import { compareTexts, compareWords } from '../text-diff.js'
import { TransferListState } from '../transfer-list.js'
import { TreeSelectState } from '../tree-select.js'
import { TreeState } from '../tree.js'
import type { TreeItem } from '../tree.js'
import { stubChatLayout } from './chat-message-layout.js'

afterEach(() => {
  document.body.replaceChildren()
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

  it('reuses WeakMap folded text across repeated queries and invalidates immediately on in-place mutation or locale change', () => {
    const keywords = ['appearance', 'dark']
    const items: CommandItem[] = [
      { value: 'a', label: 'Theme Settings', keywords, description: 'Adjust colors' },
      { value: 'b', label: 'Istanbul Report', description: 'City metrics' },
    ]
    const state = new CommandPaletteState('perf-weakmap-cp')
    state.started = true

    // Prime cache with a query that misses labels & keywords and inspects descriptions too.
    state.query = 'adjust'
    expect(state.view({ items }).groups.flatMap(g => g.entries.map(e => e.item.value))).toEqual(['a'])

    // Repeated queries over unchanged items must only fold the query itself, never re-fold item fields.
    const lowerSpy = vi.spyOn(String.prototype, 'toLocaleLowerCase')
    state.query = 'dark'
    expect(state.view({ items }).groups.flatMap(g => g.entries.map(e => e.item.value))).toEqual(['a'])
    expect(lowerSpy).toHaveBeenCalledTimes(1)

    lowerSpy.mockClear()
    state.query = 'metrics'
    expect(state.view({ items }).groups.flatMap(g => g.entries.map(e => e.item.value))).toEqual(['b'])
    expect(lowerSpy).toHaveBeenCalledTimes(1)

    // In-place mutation of label, description, and keywords (element replacement & push) must invalidate immediately.
    items[0]!.label = 'Renamed Command'
    state.query = 'renamed'
    expect(state.view({ items }).groups.flatMap(g => g.entries.map(e => e.item.value))).toEqual(['a'])

    items[0]!.description = 'Fresh summary'
    state.query = 'fresh'
    expect(state.view({ items }).groups.flatMap(g => g.entries.map(e => e.item.value))).toEqual(['a'])

    keywords[0] = 'palette'
    state.query = 'palette'
    expect(state.view({ items }).groups.flatMap(g => g.entries.map(e => e.item.value))).toEqual(['a'])

    keywords.push('contrast')
    state.query = 'contrast'
    expect(state.view({ items }).groups.flatMap(g => g.entries.map(e => e.item.value))).toEqual(['a'])

    // Locale change must invalidate cached folds for Turkish dotted/dotless I.
    state.query = 'ıstanbul'
    expect(state.view({ items, locale: 'en' }).total).toBe(0)
    expect(state.view({ items, locale: 'tr' }).groups.flatMap(g => g.entries.map(e => e.item.value))).toEqual(['b'])
  })
})

describe('AutocompleteState WeakMap & Set hot paths', () => {
  it('reuses WeakMap folded labels across repeated keystrokes and reacts immediately to in-place mutations and locale changes', () => {
    const items = Array.from({ length: 100 }, (_, i) => ({
      value: `item-${i}`,
      label: i === 0 ? 'Istanbul' : `Option ${i}`,
      textValue: undefined as string | undefined,
    }))
    const state = new AutocompleteState({ items, selectionMode: 'multiple', defaultInputValue: 'opt' })
    expect(state.filteredItems).toHaveLength(99)

    // Subsequent keystrokes fold only the query (1 call), never re-folding the 100 cached items.
    const lowerSpy = vi.spyOn(String.prototype, 'toLocaleLowerCase')
    state.input('option 4')
    expect(state.filteredItems.map(item => item.value)).toContain('item-42')
    expect(lowerSpy).toHaveBeenCalledTimes(1)

    lowerSpy.mockClear()
    state.input('option 42')
    expect(state.filteredItems.map(item => item.value)).toEqual(['item-42'])
    expect(lowerSpy).toHaveBeenCalledTimes(1)

    // In-place mutation of label and textValue immediately invalidates the WeakMap entry.
    items[42]!.label = 'Updated Choice'
    state.input('updated')
    expect(state.filteredItems.map(item => item.value)).toEqual(['item-42'])

    items[42]!.textValue = 'Custom Alias'
    state.input('alias')
    expect(state.filteredItems.map(item => item.value)).toEqual(['item-42'])

    // Locale switch invalidates Turkish I folding immediately.
    state.input('ıstanbul')
    state.sync({ ...state.options, locale: 'en' })
    expect(state.filteredItems).toHaveLength(0)
    state.sync({ ...state.options, locale: 'tr' })
    expect(state.filteredItems.map(item => item.value)).toEqual(['item-0'])

    // Set-backed selection removal and clear preserve disabled items cleanly.
    state.sync({ ...state.options, locale: 'en', disabledKeys: ['item-0'], defaultSelectedKeys: undefined })
    state.setSelectedKeys(['item-0', 'item-1', 'item-2'])
    state.remove('item-999')
    expect(state.selectedKeys).toEqual(['item-0', 'item-1', 'item-2'])
    state.remove('item-1')
    expect(state.selectedKeys).toEqual(['item-0', 'item-2'])
    state.clear()
    expect(state.selectedKeys).toEqual(['item-0'])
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

  it('aligns multi-line hunks using flat Float64Array buffers and diffs words using Int32Array token IDs', () => {
    const before = [
      'alpha beta gamma delta',
      'completely removed line one',
      'epsilon zeta eta theta',
      'iota kappa lambda mu',
    ].join('\n')
    const after = [
      'brand new intro unrelated words',
      'alpha beta gamma UPDATED',
      'epsilon zeta eta CHANGED',
      'iota kappa lambda mu',
    ].join('\n')

    const diff = compareTexts(before, after)
    expect(diff.status).toBe('compared')
    if (diff.status === 'compared') {
      const changeBlocks = diff.blocks.filter(block => block.kind === 'change')
      expect(changeBlocks).toHaveLength(1)
      expect(changeBlocks[0]!.pairs).toEqual([
        { old: undefined, new: 0 },
        { old: 0, new: 1 },
        { old: 1, new: undefined },
        { old: 2, new: 2 },
      ])
    }

    const words = compareWords('alpha beta gamma delta', 'alpha beta gamma UPDATED')
    expect(words).toBeDefined()
    expect(words!.old.filter(p => p.changed).map(p => p.text)).toEqual(['delta'])
    expect(words!.new.filter(p => p.changed).map(p => p.text)).toEqual(['UPDATED'])
  })
})

describe('TreeSelect disabled-ancestor Set and single-pass checks', () => {
  it('propagates disabled ancestors via Set lookup and maintains cascading selection across deep branches', () => {
    const items: TreeItem[] = [
      {
        value: 'root-a',
        label: 'Root A',
        children: [
          {
            value: 'branch-disabled',
            label: 'Disabled Branch',
            children: [
              { value: 'deep-1', label: 'Deep 1', children: [{ value: 'deep-1a', label: 'Deep 1A' }] },
            ],
          },
          { value: 'leaf-open', label: 'Open Leaf' },
        ],
      },
      { value: 'root-b', label: 'Root B' },
    ]
    const disabledKeys = ['branch-disabled', ...Array.from({ length: 100 }, (_, i) => `other-${i}`)]
    const state = new TreeSelectState('ts-perf', {
      items,
      selectionMode: 'multiple',
      disabledKeys,
      defaultSelectedKeys: ['deep-1a'],
    })

    // Ancestor in disabledKeys disables all descendants without scanning disabledKeys per node.
    expect(state.tree.toggleSelected('deep-1a')).toBeUndefined()
    expect(state.tree.toggleSelected('deep-1')).toBeUndefined()
    expect(state.tree.toggleSelected('root-a')).toEqual(['root-a'])
    expect(state.tree.toggleSelected('root-a')).toEqual(['branch-disabled'])
    state.tree.toggleSelected('root-b')
    expect(state.clear()).toEqual(['branch-disabled'])
  })
})

describe('observeInteractOutside Set-based composedPath matching', () => {
  it('converts composedPath once per pointer event and ignores presses inside watched elements', () => {
    const trigger = document.createElement('button')
    const panel = document.createElement('div')
    const insideChild = document.createElement('span')
    const outside = document.createElement('div')
    panel.append(insideChild)
    document.body.append(trigger, panel, outside)

    const onOutsideA = vi.fn()
    const onOutsideB = vi.fn()
    const stopA = observeInteractOutside(() => [trigger, panel], onOutsideA)
    const stopB = observeInteractOutside(() => [panel], onOutsideB)

    try {
      const dispatchPointer = (target: Element, type: string) => {
        const event = new Event(type, { bubbles: true, composed: true })
        const spy = vi.spyOn(event, 'composedPath').mockReturnValue([target, target.parentElement!, document.body, document])
        target.dispatchEvent(event)
        return spy
      }

      // Click inside panel: neither listener fires, composedPath called once per event.
      const downInside = dispatchPointer(insideChild, 'pointerdown')
      const upInside = dispatchPointer(insideChild, 'pointerup')
      expect(downInside).toHaveBeenCalledTimes(1)
      expect(upInside).toHaveBeenCalledTimes(1)
      expect(onOutsideA).not.toHaveBeenCalled()
      expect(onOutsideB).not.toHaveBeenCalled()

      // Click on trigger: A owns trigger so A does not fire; B does not own trigger so B fires.
      dispatchPointer(trigger, 'pointerdown')
      dispatchPointer(trigger, 'pointerup')
      expect(onOutsideA).not.toHaveBeenCalled()
      expect(onOutsideB).toHaveBeenCalledTimes(1)

      // Click outside both: both fire and composedPath is still read once per event.
      const downOutside = dispatchPointer(outside, 'pointerdown')
      const upOutside = dispatchPointer(outside, 'pointerup')
      expect(downOutside).toHaveBeenCalledTimes(1)
      expect(upOutside).toHaveBeenCalledTimes(1)
      expect(onOutsideA).toHaveBeenCalledTimes(1)
      expect(onOutsideB).toHaveBeenCalledTimes(2)
    } finally {
      stopA()
      stopB()
    }
  })
})

describe('FileViewer hoisted Set lookups and mergeAriaIds', () => {
  it('classifies known image types and enforces allowed/blocked URL schemes', async () => {
    expect(fileViewerKind('photo', 'image/webp')).toBe('image')
    expect(fileViewerKind('vector', 'image/svg+xml')).toBe('image')
    expect(fileViewerKind('evil', 'image/x-unknown')).toBe('other')

    document.body.innerHTML = '<section><div class="file-viewer-stage"></div></section>'
    const root = document.querySelector('section')!
    const onFileError = vi.fn()
    const controller = new FileViewerController({ files: ['javascript:alert(1)'] })
    const disconnect = controller.connect(root, { onIndexChange() {}, onFileError, render() {} })
    try {
      await vi.waitFor(() => expect(controller.view.status).toBe('error'), { interval: 1, timeout: 2000 })
      expect(onFileError).toHaveBeenCalledWith({ index: 0, reason: 'blocked' })
    } finally {
      disconnect()
    }

    expect(mergeAriaIds(undefined, '  ', 'a b', 'b', 'c')).toBe('a b c')
    expect(mergeAriaIds(undefined, null, '   ')).toBeUndefined()
  })
})

describe('ChatMessageListController disconnect cleanup & single-lookup tracking', () => {
  it('clears retained DOM collections on disconnect and announces status transitions accurately', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const layout = stubChatLayout()
    try {
      document.body.innerHTML = `<section class="chat-message-list">
        <div class="chat-message-list-viewport" tabindex="0"><button class="chat-message-list-older" hidden></button><div class="chat-message-list-items"></div></div>
        <button class="chat-message-list-latest" hidden><span></span></button><div class="chat-message-list-status"></div></section>`
      const root = document.querySelector('section')!
      const items = root.querySelector('.chat-message-list-items')!
      const status = root.querySelector('.chat-message-list-status')!

      const msg = document.createElement('article')
      msg.className = 'chat-message'
      msg.innerHTML = '<span class="chat-message-author">Ada</span><div class="chat-message-body">Hello</div><span class="chat-message-status">Failed to send</span>'
      items.append(msg)

      const controller = new ChatMessageListController(root, () => ({ label: 'Chat' }))
      controller.connect()
      await Promise.resolve()

      // Status transition from undefined -> streaming -> undefined -> failed.
      msg.dataset.status = 'streaming'
      controller.sync()
      expect([...status.children].map(el => el.textContent)).toEqual(['Ada is writing'])

      delete msg.dataset.status
      controller.sync()
      expect([...status.children].map(el => el.textContent)).toEqual(['Ada is writing', 'Ada: Hello'])

      msg.dataset.status = 'failed'
      controller.sync()
      expect([...status.children].map(el => el.textContent)).toEqual(['Ada is writing', 'Ada: Hello', 'Ada: Failed to send'])

      controller.disconnect()
      const internal = controller as unknown as { known: Map<HTMLElement, unknown>; unseen: Set<HTMLElement>; messages: HTMLElement[] }
      expect(internal.known.size).toBe(0)
      expect(internal.unseen.size).toBe(0)
      expect(internal.messages).toHaveLength(0)
    } finally {
      layout.restore()
      vi.useRealTimers()
    }
  })
})
