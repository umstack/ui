import { describe, expect, it } from 'vitest'
import { TransferListState } from '../transfer-list.js'
import type { TransferListOptions, TransferListSide } from '../transfer-list.js'

const items = [
  { value: 'a', label: 'Anna' },
  { value: 'b', label: 'Bohdan', description: 'Anatomy' },
  { value: 'c', label: 'Clara', disabled: true },
  { value: 'd', label: 'Diana' },
  { value: 'e', label: 'Emil' },
]
const create = (options: Partial<TransferListOptions> = {}) => new TransferListState('t', { items, ...options })
const rows = (state: TransferListState, side: TransferListSide) => state.view[side].rows.map(row => row.value).join('')
const selected = (state: TransferListState, side: TransferListSide) =>
  state.view[side].rows.filter(row => row.selected).map(row => row.value).join('')

describe('TransferListState', () => {
  it('selects only the shown, enabled items and keeps the rest of the selection', () => {
    const state = create()
    state.select('available', 'e')
    state.search('available', 'ana')
    expect(rows(state, 'available')).toBe('bd')
    state.toggleShown('available')
    expect(state.view.available).toMatchObject({ selectedShown: 'all', selectAllText: 'Select all shown', count: '3 of 5 selected, 1 not shown' })
    state.search('available', '')
    expect(selected(state, 'available')).toBe('bde')
    state.search('available', 'ana')
    state.toggleShown('available')
    state.search('available', '')
    expect(selected(state, 'available')).toBe('e')
    state.toggleShown('available')
    expect([selected(state, 'available'), state.view.available.selectedShown]).toEqual(['abde', 'all'])
  })

  it('appends moved items in list order and keeps values whose items are not loaded', () => {
    const state = create({ defaultValue: ['x', 'd', 'd'] })
    expect(rows(state, 'chosen')).toBe('d')
    state.select('available', 'e')
    state.select('available', 'a')
    expect(state.move('available')).toEqual(['x', 'd', 'a', 'e'])
    state.select('chosen', 'd')
    expect(state.move('chosen')).toEqual(['x', 'a', 'e'])
    // An item that comes back is not selected already.
    expect([rows(state, 'available'), selected(state, 'available')]).toEqual(['bcd', ''])
  })

  it('puts the active row next to the gap, or in the other list when the search shows nothing more', () => {
    const state = create()
    state.select('available', 'b')
    state.move('available')
    expect(state.takeOutcome()).toMatchObject({ focus: 'available', message: 'Bohdan moved to Chosen.' })
    expect(state.view.available.activeId).toBe('t-available-item-c')
    expect(state.takeOutcome()).toBeUndefined()
    state.search('available', 'emil')
    state.toggleShown('available')
    state.move('available')
    expect(state.takeOutcome()?.focus).toBe('chosen')
    expect(state.view.chosen.activeId).toBe('t-chosen-item-e')
    expect(state.view.available.message).toBe('No matches')
  })

  it('reports and settles a controlled move only when the owner accepts it', () => {
    const state = create({ value: ['a'] })
    state.select('chosen', 'a')
    expect(state.move('chosen')).toEqual([])
    expect(state.takeOutcome()).toBeUndefined()
    expect([state.value, selected(state, 'chosen')]).toEqual([['a'], 'a'])
    state.sync({ items, value: [] })
    expect(state.takeOutcome()?.message).toBe('Anna moved to Available.')
    expect(selected(state, 'available')).toBe('')
  })

  it('reorders a selection as a block that stops at the edges', () => {
    const state = create({ defaultValue: ['a', 'b', 'd', 'e'], reorderable: true })
    state.select('chosen', 'b')
    state.select('chosen', 'd')
    expect(state.reorder(-1)).toEqual(['b', 'd', 'a', 'e'])
    expect(state.view.orders.map(action => action.inactive)).toEqual([true, false])
    expect(state.reorder(-1)).toBeUndefined()
    expect(state.reorder(1)).toEqual(['a', 'b', 'd', 'e'])
    expect(state.reorder(1)).toEqual(['a', 'e', 'b', 'd'])
    expect(state.takeOutcome()).toEqual({ value: ['a', 'e', 'b', 'd'], message: '2 items moved to position 3 of 4.' })
  })

  it('leaves items hidden by the search in place while the shown ones are reordered', () => {
    const state = create({ defaultValue: ['a', 'e', 'b', 'd'], reorderable: true })
    state.search('chosen', 'an')
    expect(rows(state, 'chosen')).toBe('abd')
    state.select('chosen', 'b')
    expect(state.reorder(-1)).toEqual(['b', 'e', 'a', 'd'])
  })

  it('never selects or moves a disabled item, but lets it be the active row', () => {
    const state = create({ defaultValue: ['c'], reorderable: true })
    state.select('chosen', 'c')
    state.toggleShown('chosen')
    expect([selected(state, 'chosen'), state.move('chosen', true), state.reorder(1, true)]).toEqual(['', undefined, undefined])
    expect(state.view.chosen).toMatchObject({ activeId: 't-chosen-item-c', selectedShown: 'none' })
  })

  it('settles a move that the owner stored in another order, or accepted after more navigation', () => {
    const state = create({ value: ['e'] })
    state.select('available', 'a')
    state.move('available')
    state.navigate('available', 1)
    state.sync({ items, value: ['a', 'e'] })
    // The user has moved on, so the change is only announced.
    expect(state.takeOutcome()).toMatchObject({ message: 'Anna moved to Chosen.', focus: undefined })
  })

  it('reorders the active row when every selected item is hidden by the search', () => {
    const state = create({ defaultValue: ['a', 'd', 'e'], reorderable: true })
    state.select('chosen', 'a')
    state.search('chosen', 'i')
    expect(rows(state, 'chosen')).toBe('de')
    state.navigate('chosen', 'last')
    expect(state.reorder(-1, true)).toEqual(['a', 'e', 'd'])
  })

  it('extends a range from its anchor and shrinks it again', () => {
    const state = create()
    state.navigate('available', 1, true)
    state.navigate('available', 2, true)
    expect(selected(state, 'available')).toBe('abd')
    state.navigate('available', -2, true)
    expect(selected(state, 'available')).toBe('ab')
    state.navigate('available', 'last')
    state.navigate('available', 1)
    expect([selected(state, 'available'), state.view.available.activeId]).toEqual(['ab', 't-available-item-e'])
  })
})
