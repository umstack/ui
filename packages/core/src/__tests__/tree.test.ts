import { afterEach, describe, expect, it, vi } from 'vitest'
import { TreeController, TreeState } from '../tree.js'
import type { TreeItem, TreeOptions } from '../tree.js'

const items: TreeItem[] = [
  { value: 'a', label: 'Alpha', children: [{ value: 'a1', label: 'First' }, { value: 'a2', label: 'Second' }] },
  { value: 'b', label: 'Beta' },
]
const keys = (state: TreeState) => state.rows.map(row => row.key)
const settle = async () => { for (let i = 0; i < 4; i++) await Promise.resolve() }

describe('TreeState', () => {
  it('ignores repeated values, including a cycle, and counts only the items it shows', () => {
    const looped: TreeItem = { value: 'loop', label: 'Loop' }
    looped.children = [looped, { value: 'leaf', label: 'Leaf' }]
    const state = new TreeState({ items: [looped, { value: 'leaf', label: 'Again' }], defaultExpandedKeys: ['loop'] })
    expect(state.rows.map(({ item, attributes }) => [item.label, attributes['aria-posinset'], attributes['aria-setsize']]))
      .toEqual([['Loop', '1', '1'], ['Leaf', '1', '1']])
  })

  it('keeps selected and expanded keys whose branches are not loaded yet', () => {
    const state = new TreeState({ items, selectionMode: 'multiple', defaultSelectedKeys: ['later'], defaultExpandedKeys: ['later'] })
    expect(state.toggleSelected('b')).toEqual(['later', 'b'])
    expect(state.setExpanded('a', true)).toEqual(['later', 'a'])
    expect(state.toggleAll()).toEqual(['later', 'b', 'a', 'a1', 'a2'])
    expect(state.toggleAll()).toEqual(['later'])
  })

  it('honors disallowEmptySelection and reports no change for a rejected gesture', () => {
    const state = new TreeState({ items, selectionMode: 'single', defaultSelectedKeys: ['b'], disallowEmptySelection: true })
    expect(state.toggleSelected('b')).toBeUndefined()
    expect(state.selectedKeys).toEqual(['b'])
    expect(state.setExpanded('b', true)).toBeUndefined()
  })

  it('replaces only the rows that trade the tab stop, and every row once an item was edited in place', () => {
    const own: TreeItem[] = [{ value: 'x', label: 'X' }, { value: 'y', label: 'Y' }, { value: 'z', label: 'Z' }]
    const state = new TreeState({ items: own })
    const before = state.rows
    expect(state.setActive('item:y')).toBe(true)
    expect(state.rows.map((row, index) => row === before[index])).toEqual([false, false, true])
    expect(before.map(row => row.tabIndex)).toEqual([0, -1, -1])
    expect(state.rows.map(row => row.tabIndex)).toEqual([-1, 0, -1])
    own[2]!.label = 'Renamed'
    state.setActive('item:x')
    expect(state.rows.map(row => row.text)).toEqual(['X', 'Y', 'Renamed'])
  })

  it.each<[string, (item: TreeItem & Record<string, unknown>) => void]>([
    ['a description', item => { item.description = 'New' }],
    ['a field of the owner', item => { item.icon = 'star' }],
    ['one field for another without a value', item => { delete item.count; item.icon = undefined }],
    ['the inside of an object', item => { (item.meta as { read: boolean }).read = true }],
  ])('makes new rows when the tab stop moves after %s changed in place', (_, edit) => {
    const last: TreeItem & Record<string, unknown> = { value: 'z', label: 'Z', count: 1, meta: { read: false } }
    const state = new TreeState({ items: [{ value: 'x', label: 'X' }, { value: 'y', label: 'Y' }, last] })
    const before = state.rows
    edit(last)
    state.setActive('item:y')
    expect(state.rows[2]).not.toBe(before[2])
  })

  it('reads one-shot iterables once', () => {
    const state = new TreeState({ items, selectionMode: 'multiple', selectedKeys: new Set(['b']).values(), expandedKeys: new Set(['a']).values() })
    expect(keys(state)).toEqual(['item:a', 'item:a1', 'item:a2', 'item:b'])
    expect(state.selectedKeys).toEqual(['b'])
    expect(state.expandedKeys).toEqual(['a'])
  })

  it('shows an open branch as loading without starting work, and leaves loading to the owner without a loader', () => {
    const loadChildren = vi.fn()
    const lazy: TreeItem[] = [{ value: 'lazy', label: 'Lazy', hasChildren: true }]
    const state = new TreeState({ items: lazy, defaultExpandedKeys: ['lazy'], loadChildren })
    expect(keys(state)).toEqual(['item:lazy', 'loading:lazy'])
    expect(loadChildren).not.toHaveBeenCalled()
    state.sync({ items: lazy })
    expect(state.load(() => {})).toBe(true)
    expect(state.announcement).toBe('Lazy: Loading…')
    expect(state.load(() => {})).toBe(false)
    expect(loadChildren).not.toHaveBeenCalled()
    state.sync({ items: [{ ...lazy[0]!, children: [{ value: 'x', label: 'X' }] }] })
    expect(keys(state)).toEqual(['item:lazy', 'item:x'])
  })

  it('ignores a result for an item that was removed or a tree that stopped', async () => {
    const pending: { resolve: (items: TreeItem[]) => void; signal: AbortSignal }[] = []
    const changed = vi.fn()
    const options: TreeOptions = {
      items: [{ value: 'one', label: 'One', hasChildren: true }], defaultExpandedKeys: ['one'],
      loadChildren: (_item, { signal }) => new Promise(resolve => { pending.push({ resolve, signal }) }),
    }
    const state = new TreeState(options)
    expect(state.load(changed)).toBe(true)
    expect(state.load(changed)).toBe(false)
    state.sync({ ...options, items: [] })
    state.load(changed)
    expect(pending[0]!.signal.aborted).toBe(true)
    state.sync(options)
    state.load(changed)
    state.abortLoads()
    for (const { resolve } of pending) resolve([{ value: 'late', label: 'Late' }])
    await settle()
    expect(changed).not.toHaveBeenCalled()
    expect(keys(state)).toEqual(['item:one', 'loading:one'])
    // Connecting again starts a new request.
    expect(state.load(changed)).toBe(true)
    expect(pending).toHaveLength(3)
  })

  it('retries a failed branch that the owner closes and opens', async () => {
    const loadChildren = vi.fn(() => Promise.reject(new Error('offline')))
    const options: TreeOptions = { items: [{ value: 'one', label: 'One', hasChildren: true }], loadChildren }
    const state = new TreeState({ ...options, expandedKeys: ['one'] })
    for (const expandedKeys of [['one'], [], ['one']]) {
      state.sync({ ...options, expandedKeys })
      state.load(() => {})
      await settle()
    }
    expect(loadChildren).toHaveBeenCalledTimes(2)
  })

  it('drops a request once the owner supplies the children', async () => {
    let fail!: (error: Error) => void
    let signal!: AbortSignal
    const changed = vi.fn()
    const item: TreeItem = { value: 'one', label: 'One', hasChildren: true }
    const options: TreeOptions = {
      items: [item], defaultExpandedKeys: ['one'],
      loadChildren: (_item, context) => new Promise((_resolve, reject) => { fail = reject; signal = context.signal }),
    }
    const state = new TreeState(options)
    state.load(changed)
    state.sync({ ...options, items: [{ ...item, children: [{ value: 'x', label: 'X' }] }] })
    state.load(changed)
    expect(signal.aborted).toBe(true)
    fail(new Error('offline'))
    await settle()
    expect(state.announcement).toBe('One: Loaded')
    expect(changed).not.toHaveBeenCalled()
  })

  it('forks a copy that leaves the original alone', () => {
    const state = new TreeState({ items, defaultExpandedKeys: ['a'] })
    expect(keys(state.fork({ items: [items[1]!] }))).toEqual(['item:b'])
    expect(keys(state.fork({ items }))).toEqual(['item:a', 'item:a1', 'item:a2', 'item:b'])
    expect(keys(state)).toEqual(['item:a', 'item:a1', 'item:a2', 'item:b'])
  })

  it('treats a loader that throws as a failed load and retries when the branch opens again', async () => {
    const loadChildren = vi.fn(() => { throw new Error('offline') })
    const state = new TreeState({ items: [{ value: 'one', label: 'One', hasChildren: true }], defaultExpandedKeys: ['one'], loadChildren })
    state.load(() => {})
    await settle()
    expect(keys(state)).toEqual(['item:one', 'error:one'])
    state.setExpanded('one', false)
    state.load(() => {})
    state.setExpanded('one', true)
    expect(keys(state)).toEqual(['item:one', 'loading:one'])
    state.load(() => {})
    expect(loadChildren).toHaveBeenCalledTimes(2)
    await settle()
  })
})

describe('TreeController', () => {
  let abort: AbortController
  afterEach(() => { abort.abort(); document.body.replaceChildren() })

  function setup(options: TreeOptions, content: (label: string) => string = label => label) {
    const root = document.createElement('div')
    document.body.append(root)
    const state = new TreeState(options)
    const render = () => {
      const current = new Map([...root.children].map(node => [(node as HTMLElement).dataset.treeKey, node as HTMLElement]))
      root.replaceChildren(...state.rows.map(row => {
        const existing = current.get(row.key)
        const node = existing ?? document.createElement('div')
        if (!existing) node.innerHTML = content(row.text)
        for (const [name, value] of Object.entries(row.attributes)) { if (value === undefined) node.removeAttribute(name); else node.setAttribute(name, value) }
        node.tabIndex = row.tabIndex
        return node
      }))
      controller.paint()
    }
    const controller = new TreeController(state, root, render)
    abort = new AbortController()
    controller.connect(abort.signal)
    render()
    return { state, controller, render, row: (value: string) => root.querySelector<HTMLElement>(`[data-tree-key="item:${value}"]`)! }
  }

  it('leaves controls inside custom content alone', () => {
    const onAction = vi.fn()
    const { row } = setup({ items, onAction }, label => `${label}<button>Rename</button>`)
    const button = row('b').querySelector('button')!
    button.click()
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    button.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    expect(onAction).not.toHaveBeenCalled()
  })

  it('restores focus after a browser reports removal as focus loss, but not after the user leaves', async () => {
    const { state, controller, render, row } = setup({ items, defaultExpandedKeys: ['a'] })
    row('a2').focus()
    row('a2').blur()
    await settle()
    state.setExpanded('a', false)
    render()
    expect(row('a2')).toBeNull()
    expect(document.activeElement).toBe(document.body)

    // Moving a node also reports focus loss, although the node is back in the document by the time of painting.
    controller.focus('item:b')
    const moved = row('b')
    moved.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
    moved.parentElement!.prepend(moved)
    moved.blur()
    controller.paint()
    expect(document.activeElement).toBe(moved)
    render()

    controller.focus('item:a')
    const removed = row('a')
    removed.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
    removed.remove()
    await settle()
    state.sync({ items: [items[1]!] })
    render()
    expect(document.activeElement).toBe(row('b'))
  })

  it('starts a new range when the first item of the old one is gone', () => {
    const list = ['a', 'b', 'c', 'd', 'e'].map(value => ({ value, label: value.toUpperCase() }))
    const { state, render, row } = setup({ items: list, selectionMode: 'multiple' })
    const press = (value: string, key: string, shiftKey = false) => row(value).dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }))
    row('a').focus()
    press('a', ' ')
    state.sync({ items: list.slice(1), selectionMode: 'multiple' })
    render()
    row('b').focus()
    press('b', 'ArrowDown', true)
    expect(state.selectedKeys).toEqual(['a', 'b', 'c'])
  })

  it('searches onward from an error row', async () => {
    const { controller } = setup({
      items: [{ value: 'm1', label: 'Mail' }, { value: 'r', label: 'Remote', hasChildren: true }, { value: 'm2', label: 'Music' }],
      defaultExpandedKeys: ['r'], loadChildren: () => Promise.reject(new Error('offline')),
    })
    await settle()
    controller.focus('error:r')
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true, cancelable: true }))
    expect((document.activeElement as HTMLElement).dataset.treeKey).toBe('item:m2')
  })

  it('fires once for a held key and ignores handled or composing events', () => {
    const onAction = vi.fn()
    const { row } = setup({ items, onAction })
    row('b').focus()
    for (const options of [{}, { repeat: true }, { isComposing: true }]) {
      row('b').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...options }))
    }
    expect(onAction).toHaveBeenCalledExactlyOnceWith('b')
  })
})
