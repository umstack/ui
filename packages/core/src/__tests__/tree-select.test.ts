import { describe, expect, it } from 'vitest'
import { TreeSelectState } from '../tree-select.js'
import type { TreeSelectOptions } from '../tree-select.js'
import type { TreeItem } from '../tree.js'

const items: TreeItem[] = [
  { value: 'a', label: 'A', children: [
    { value: 'a1', label: 'A1' },
    { value: 'a2', label: 'A2', disabled: true, children: [{ value: 'a21', label: 'A21' }] },
  ] },
  { value: 'b', label: 'Ґанок', children: [{ value: 'b1', label: 'Сад' }, { value: 'b2', label: 'Сад і парк' }] },
  { value: 'c', label: 'C' },
]
const setup = (options: TreeSelectOptions = {}) => new TreeSelectState('field', { items, selectionMode: 'multiple', ...options })

describe('TreeSelectState', () => {
  it('shortens any equivalent selection and keeps values it does not know', () => {
    expect(setup({ defaultSelectedKeys: ['later', 'b2', 'b1', 'b1', 'a1'] }).selectedKeys).toEqual(['a1', 'b', 'later'])
    expect(setup({ defaultSelectedKeys: ['b', 'b1'] }).selectedKeys).toEqual(['b'])
    expect(setup({ selectionMode: 'single', defaultSelectedKeys: ['b1', 'c'] }).selectedKeys).toEqual(['b1'])
  })

  it('protects a disabled branch as a whole, whether it is ticked or not', () => {
    const state = setup({ defaultSelectedKeys: ['a21'] })
    expect(state.tree.toggleSelected('a21')).toBeUndefined()
    expect(state.tree.toggleSelected('a')).toEqual(['a'])
    expect(state.tree.toggleSelected('a')).toEqual(['a2'])
    state.tree.toggleSelected('c')
    expect(state.clear()).toEqual(['a2'])
    expect(setup({ disabledKeys: ['b'] }).tree.toggleSelected('b1')).toBeUndefined()
  })

  it('grows and shrinks a range from the selection it started with', () => {
    const state = setup({ defaultSelectedKeys: ['a1'], defaultExpandedKeys: ['b'] })
    const baseline = state.tree.selectedKeys
    expect(state.tree.selectRange('b1', 'c', baseline)).toEqual(['a1', 'b', 'c'])
    expect(state.tree.selectRange('b1', 'b1', baseline)).toEqual(['a1', 'b1'])
  })

  it('finds Ukrainian labels by every typed word and survives new items while searching', () => {
    const state = setup()
    state.setOpen(true)
    state.search('ПАРК сад')
    expect(state.view.rows.map(row => row.item.value)).toEqual(['b', 'b2'])
    state.search('ганок')
    expect(state.view.rows.map(row => row.item.value)).toEqual(['b'])
    state.sync({ items: [...items, { value: 'd', label: 'Другий ганок' }], selectionMode: 'multiple' })
    expect(state.view.rows.map(row => row.item.value)).toEqual(['b', 'd'])
    state.setOpen(false)
    expect(state.view.rows).toEqual([])
  })
})
