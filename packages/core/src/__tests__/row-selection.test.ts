import { describe, expect, it, vi } from 'vitest'
import { RowSelection } from '../row-selection.js'

describe('RowSelection', () => {
  it('handles empty and single-row collections without errors', () => {
    const empty = new RowSelection({ keys: [] })
    expect(empty.snapshot.selectAllState).toBe('none')
    expect(empty.toggleAll()).toEqual([])

    const single = new RowSelection({ keys: ['рядок-1'] })
    single.toggle('рядок-1')
    expect(single.snapshot.selectedKeys).toEqual(['рядок-1'])
    expect(single.snapshot.selectAllState).toBe('all')
    single.toggleAll()
    expect(single.snapshot.selectedKeys).toEqual([])
    expect(single.snapshot.selectAllState).toBe('none')
  })

  it('extends and shrinks Shift ranges while skipping disabled rows and preserving outside selections', () => {
    const onSelectionChange = vi.fn()
    const selection = new RowSelection({
      keys: ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'],
      disabledKeys: ['r3'],
      onSelectionChange,
    })

    // Select r6 first, then anchor at r2
    selection.toggle('r6')
    selection.toggle('r2')
    expect(selection.snapshot.selectedKeys).toEqual(['r2', 'r6'])
    expect(selection.snapshot.selectAllState).toBe('some')
    expect(selection.snapshot.isIndeterminate).toBe(true)

    // Shift+click r5 selects r2..r5 (skipping disabled r3), keeping r6
    selection.toggle('r5', { shiftKey: true })
    expect(selection.snapshot.selectedKeys).toEqual(['r2', 'r4', 'r5', 'r6'])

    // Shift+click back to r4 shrinks the range to r2..r4 while keeping r6
    selection.toggle('r4', { shiftKey: true })
    expect(selection.snapshot.selectedKeys).toEqual(['r2', 'r4', 'r6'])

    // Reverse Shift range from anchor r2 up to r1
    selection.toggle('r1', { shiftKey: true })
    expect(selection.snapshot.selectedKeys).toEqual(['r1', 'r2', 'r6'])

    // Uncheck r4 (sets deselect anchor) then Shift+click r6 -> range deselects
    selection.selectAll()
    expect(selection.snapshot.selectAllState).toBe('all')
    expect(selection.snapshot.selectedKeys).toEqual(['r1', 'r2', 'r4', 'r5', 'r6'])

    selection.toggle('r4')
    selection.toggle('r6', { shiftKey: true })
    expect(selection.snapshot.selectedKeys).toEqual(['r1', 'r2'])
    expect(onSelectionChange).toHaveBeenCalled()
  })

  it('prunes removed rows and resets stale anchors when data changes, or preserves hidden selection when configured', () => {
    const pruned = new RowSelection({
      keys: ['a', 'b', 'c', 'd'],
      defaultSelectedKeys: ['a', 'c'],
    })
    pruned.toggle('b') // anchor = 'b', selected = ['a', 'b', 'c']
    pruned.sync({ keys: ['a', 'd'] })
    expect(pruned.snapshot.selectedKeys).toEqual(['a'])
    expect(pruned.snapshot.anchor).toBeUndefined()

    // With preserveHiddenSelection: filtered-out rows stay selected while toggleAll acts on visible rows
    const filtered = new RowSelection({
      keys: ['a', 'b', 'c'],
      defaultSelectedKeys: ['a', 'c'],
      preserveHiddenSelection: true,
    })
    filtered.sync({ keys: ['b', 'c'], preserveHiddenSelection: true })
    expect(filtered.snapshot.selectedKeys).toEqual(['c', 'a'])
    expect(filtered.snapshot.selectAllState).toBe('some')

    filtered.toggleAll() // selects b & c, keeping hidden a
    expect(filtered.snapshot.selectedKeys).toEqual(['b', 'c', 'a'])
    expect(filtered.snapshot.selectAllState).toBe('all')

    filtered.toggleAll() // deselects visible b & c, keeping hidden a
    expect(filtered.snapshot.selectedKeys).toEqual(['a'])
    expect(filtered.snapshot.selectAllState).toBe('none')
  })

  it('supports controlled mode and scales cleanly to many rows', () => {
    const keys = Array.from({ length: 1000 }, (_, i) => `row-${i}`)
    let controlled: string[] = ['row-10']
    const onSelectionChange = vi.fn((next: string[]) => {
      controlled = next
    })
    const sel = new RowSelection({
      keys,
      selectedKeys: controlled,
      onSelectionChange,
    })

    sel.toggle('row-10')
    expect(sel.snapshot.selectedKeys).toEqual(['row-10']) // controlled: unchanged until sync
    expect(controlled).toEqual([])

    sel.sync({ keys, selectedKeys: controlled, onSelectionChange })
    expect(sel.snapshot.selectedKeys).toEqual([])

    sel.selectRange('row-5', 'row-15')
    expect(controlled).toHaveLength(11)
    expect(controlled[0]).toBe('row-5')
    expect(controlled.at(-1)).toBe('row-15')
  })

  it('does not bring back rows that the owner cleared between two Shift clicks', () => {
    const keys = ['a', 'b', 'c', 'd', 'e']
    const sel = new RowSelection({ keys, selectedKeys: ['e', 'a'] })
    const requested: string[][] = []
    const onSelectionChange = (next: string[]) => {
      requested.push(next)
      sel.sync({ keys, selectedKeys: next, onSelectionChange })
    }
    sel.sync({ keys, selectedKeys: ['e'], onSelectionChange })
    sel.toggle('a')
    sel.toggle('c', { shiftKey: true })
    expect(requested.at(-1)).toEqual(['a', 'b', 'c', 'e'])

    sel.sync({ keys, selectedKeys: [], onSelectionChange })
    sel.toggle('b', { shiftKey: true })
    expect(requested.at(-1)).toEqual(['a', 'b'])
  })

  it('reads a one-time iterable of selected keys only once', () => {
    const sel = new RowSelection({ keys: ['a', 'b'], selectedKeys: ['a'].values() })
    expect(sel.snapshot.selectedKeys).toEqual(['a'])
    expect(sel.toggle('b')).toEqual(['a', 'b'])
  })
})
