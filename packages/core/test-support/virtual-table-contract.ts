import { afterEach, describe, expect, it, vi } from 'vitest'
import type { VirtualTableOptions } from '../src/virtual-table.js'

export interface VirtualTableTestView {
  container: HTMLElement
  update: (props: Partial<VirtualTableOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

const people = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `p${index}`, name: `Person ${index}`, score: (index * 7) % count }))

/** The same VirtualTable behavior in all seven adapters. */
export function virtualTableContract(adapter: string, mount: (props: VirtualTableOptions) => Promise<VirtualTableTestView>) {
  describe(`${adapter} VirtualTable`, () => {
    let view: VirtualTableTestView | undefined
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      document.body.replaceChildren()
    })
    const setup = async (props: Partial<VirtualTableOptions> = {}) => {
      view = await mount({
        columns: [{ key: 'name', label: 'Name' }, { key: 'score', label: 'Score', sortable: true, align: 'end' }],
        rows: people(1000),
        label: 'People',
        ...props,
      })
      await view.flush()
    }
    const all = <E extends HTMLElement>(selector: string) => [...view!.container.querySelectorAll<E>(selector)]
    const one = <E extends HTMLElement>(selector: string) => view!.container.querySelector<E>(selector)!
    const keys = () => all('[data-row-key]').map(row => row.dataset.rowKey!)
    const press = async (selector: string, init: MouseEventInit = {}) => {
      one(selector).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }))
      await view!.flush()
    }
    const scrollTo = async (top: number) => {
      const scroll = one('.virtual-table-scroll')
      scroll.scrollTop = top
      scroll.dispatchEvent(new Event('scroll'))
      await view!.flush()
    }

    it('keeps only the rows in view in the page, and tells assistive technology about all of them', async () => {
      await setup()
      expect(one('table').getAttribute('aria-label')).toBe('People')
      expect(one('table').getAttribute('aria-rowcount')).toBe('1001')
      expect(keys()[0]).toBe('p0')
      expect(keys().length).toBeLessThan(40)

      await scrollTo(1000 * 40)
      expect(keys().at(-1)).toBe('p999')
      expect(one('[data-row-key="p999"]').getAttribute('aria-rowindex')).toBe('1001')

      // A filter makes the table shorter than the scroll position.
      await view!.update({ rows: people(5) })
      expect(keys()).toEqual(['p0', 'p1', 'p2', 'p3', 'p4'])
    })

    it('sorts by a column, says so, and leaves the order to an owner who controls it', async () => {
      const onSortChange = vi.fn()
      await setup({ rows: people(10), onSortChange })
      await press('[data-table-sort="score"]')
      await press('[data-table-sort="score"]')
      expect(onSortChange.mock.calls.map(([sort]) => sort)).toEqual([{ key: 'score', direction: 'asc' }, { key: 'score', direction: 'desc' }])
      expect(all('[data-row-key] td').map(cell => cell.textContent)).toEqual(['9', '8', '7', '6', '5', '4', '3', '2', '1', '0'])
      expect(one('th[aria-sort="descending"]').textContent).toBe('Score')
      expect(one('[role="status"]').textContent).toBe('Sorted by Score, descending')

      await view!.update({ sort: { key: 'score', direction: 'asc' } })
      await press('[data-table-sort="score"]')
      expect(one('[data-row-key] td').textContent).toBe('0')
    })

    it('selects a range with Shift over rows that are not in the page, and all rows at once', async () => {
      const onSelectionChange = vi.fn()
      await setup({ selectionMode: 'multiple', disabledKeys: ['p2'], onSelectionChange })
      expect(one<HTMLInputElement>('[data-table-select="p2"]').disabled).toBe(true)
      await press('[data-table-select="p1"]')
      expect(one<HTMLInputElement>('thead input').indeterminate).toBe(true)
      await scrollTo(900 * 40)
      await press('[data-table-select="p900"]', { shiftKey: true })
      expect(onSelectionChange.mock.lastCall![0]).toHaveLength(899)
      expect(one('[role="status"]').textContent).toBe('899 rows selected')
      await press('thead input')
      expect(onSelectionChange.mock.lastCall![0]).toHaveLength(999)
      expect(one<HTMLInputElement>('[data-table-select="p900"]').checked).toBe(true)
    })

    it('shows the selection of its owner, also after a press that the owner refused', async () => {
      const onSelectionChange = vi.fn()
      await setup({ selectionMode: 'single', selectedKeys: ['p1'], onSelectionChange })
      await press('[data-table-select="p3"]')
      expect(onSelectionChange).toHaveBeenCalledWith(['p3'])
      expect(all<HTMLInputElement>('.virtual-table-check').filter(box => box.checked).map(box => box.dataset.tableSelect)).toEqual(['p1'])
      await view!.update({ selectedKeys: ['p3'] })
      expect(one<HTMLInputElement>('[data-table-select="p3"]').checked).toBe(true)
      expect(one('[data-row-key="p1"]').hasAttribute('data-selected')).toBe(false)
    })

    it('asks for the rows in view, and shows where they are missing until they arrive', async () => {
      const onRangeChange = vi.fn()
      await setup({ rows: people(20).slice(0, 2), rowCount: 5000, onRangeChange })
      expect(onRangeChange).toHaveBeenCalledTimes(1)
      expect(onRangeChange.mock.lastCall![0].start).toBe(0)
      expect(keys()).toEqual(['p0', 'p1'])
      expect(one('tr[data-loading]').textContent).toBe('Loading…')
      expect(one('table').getAttribute('aria-rowcount')).toBe('5001')
      await scrollTo(2000 * 40)
      const { start, end } = onRangeChange.mock.lastCall![0]
      expect(start).toBeLessThan(2000)
      expect(end).toBeGreaterThan(2010)
      const rows: VirtualTableOptions['rows'][number][] = Array.from({ length: end })
      rows[2000] = { id: 'late', name: 'Late', score: 1 }
      await view!.update({ rows })
      expect(keys()).toEqual(['late'])
    })

    it('offers an action on a row, and says when there is nothing to show', async () => {
      const onRowAction = vi.fn()
      await setup({ rows: people(3), rowActions: true, onRowAction })
      await press('[data-row-key="p1"] .virtual-table-action')
      expect(onRowAction).toHaveBeenCalledWith('p1', { id: 'p1', name: 'Person 1', score: 1 })
      await view!.update({ rows: [] })
      expect(one('.virtual-table-empty').textContent).toBe('No rows to show')
      expect(view!.container.querySelector('table')).toBeNull()
    })
  })
}
