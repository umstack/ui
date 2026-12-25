// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import {
  buildTabBarView,
  computeTabBarOverflow,
  isTabClosable,
  nextTabAfterClose,
  reorderTabBarItems,
  resolveTabBarValue,
  type TabBarItem,
} from '../index.js'

describe('TabBar pure helpers', () => {
  const items: TabBarItem[] = [
    { value: 'pin', label: 'Головна', pinned: true },
    { value: 'a', label: 'Алгоритми' },
    { value: 'b', label: 'Бази даних', disabled: true },
    { value: 'c', label: 'Мережі' },
    { value: 'd', label: 'Безпека' },
  ]

  it('splits visible and overflow tabs by maxVisible and measured widths', () => {
    expect(computeTabBarOverflow(5, { overflow: 'more', maxVisible: 3 })).toEqual({
      visibleIndices: [0, 1, 2],
      overflowIndices: [3, 4],
    })
    expect(computeTabBarOverflow(5, { overflow: 'scroll', maxVisible: 3 })).toEqual({
      visibleIndices: [0, 1, 2, 3, 4],
      overflowIndices: [],
    })
    expect(
      computeTabBarOverflow(4, {
        overflow: 'more',
        itemWidths: [100, 100, 100, 100],
        availableWidth: 300,
        moreButtonWidth: 80,
        gap: 4,
      }),
    ).toEqual({
      visibleIndices: [0, 1],
      overflowIndices: [2, 3],
    })
    expect(computeTabBarOverflow(0, { maxVisible: 2 })).toEqual({ visibleIndices: [], overflowIndices: [] })
  })

  it('reorders items immutably and ignores out-of-bounds indices', () => {
    expect(reorderTabBarItems(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a'])
    expect(reorderTabBarItems(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b'])
    expect(reorderTabBarItems(['a', 'b'], -1, 1)).toEqual(['a', 'b'])
    expect(reorderTabBarItems(['a', 'b'], 0, 5)).toEqual(['a', 'b'])
  })

  it('chooses the next enabled tab after closing the active tab', () => {
    expect(nextTabAfterClose(items, 'a', 'a')).toBe('c')
    expect(nextTabAfterClose(items, 'd', 'd')).toBe('c')
    expect(nextTabAfterClose(items, 'c', 'a')).toBe('a')
  })

  it('enforces pinned non-closable and pinned boundary rules in buildTabBarView', () => {
    expect(isTabClosable(items[0]!, true)).toBe(false)
    expect(isTabClosable(items[1]!, true)).toBe(true)
    expect(isTabClosable(items[2]!, true)).toBe(false)

    const active = resolveTabBarValue(items, undefined, 'd')
    const view = buildTabBarView({ items, closable: true, reorderable: true, maxVisible: 3 }, active)
    expect(view.entries[0]!.closable).toBe(false)
    expect(view.entries[0]!.canMoveNext).toBe(false)
    expect(view.entries[1]!.canMovePrev).toBe(false)
    expect(view.entries[1]!.canMoveNext).toBe(true)
  })

  it('keeps the current tab in the row and puts the others that do not fit into the menu', () => {
    const view = buildTabBarView({ items, maxVisible: 3 }, 'd')
    expect(view.entries.filter(entry => !entry.hidden).map(entry => entry.item.value)).toEqual(['pin', 'a', 'd'])
    expect(view.overflow.map(entry => entry.item.value)).toEqual(['b', 'c'])
    // Its own width counts first, so a long current tab still fits next to "More".
    expect(computeTabBarOverflow(4, {
      itemWidths: [100, 100, 100, 180],
      availableWidth: 300,
      moreButtonWidth: 80,
      gap: 4,
      leadIndex: 3,
    })).toEqual({ visibleIndices: [3], overflowIndices: [0, 1, 2] })
  })

  it('leaves one tab for the Tab key when the value matches none', () => {
    const view = buildTabBarView({ items: [{ value: 'x', label: 'X', disabled: true }, ...items], maxVisible: 1 }, 'missing')
    expect(view.current).toBeUndefined()
    expect(view.entries.filter(entry => entry.tabStop).map(entry => entry.item.value)).toEqual(['pin'])
    expect(view.entries.find(entry => entry.tabStop)!.hidden).toBe(false)
  })
})
