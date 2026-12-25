import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PivotTableOptions } from '../src/pivot-table.js'

export interface PivotTableTestView {
  container: HTMLElement
  update: (props: Partial<PivotTableOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export const pivotSampleData = [
  { faculty: 'Science', dept: 'Math', term: 'Fall', enrolled: 40 },
  { faculty: 'Science', dept: 'Physics', term: 'Fall', enrolled: 60 },
  { faculty: 'Science', dept: 'Math', term: 'Spring', enrolled: 50 },
  { faculty: 'Arts', dept: 'Design', term: 'Fall', enrolled: 30 },
  { faculty: 'Arts', dept: 'Design', term: 'Spring', enrolled: 20 },
]

/** Shared contract suite proving identical PivotTable behavior across all seven adapters. */
export function pivotTableContract(adapter: string, mount: (props: PivotTableOptions) => Promise<PivotTableTestView>) {
  describe(`${adapter} PivotTable runtime`, () => {
    let view: PivotTableTestView | undefined
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<PivotTableOptions> = {}) => {
      view = await mount({
        data: pivotSampleData,
        rows: ['faculty', 'dept'],
        columns: ['term'],
        valueField: 'enrolled',
        label: 'Enrollment pivot',
        ...props,
      })
      await view.flush()
    }

    it('renders aggregated cells, row totals, column totals, and grand total', async () => {
      await setup()
      const table = view!.container.querySelector('table')!
      expect(table.getAttribute('aria-label')).toBe('Enrollment pivot')
      expect(view!.container.querySelector('tfoot .pivot-table-grand-cell')?.textContent).toBe('200')
      expect(view!.container.querySelectorAll('tbody tr.pivot-table-row')).toHaveLength(2)
    })

    it('expands hierarchical rows, switches aggregators, sorts columns, and announces updates', async () => {
      const onAggregatorChange = vi.fn()
      const onSortChange = vi.fn()
      const onExpandedChange = vi.fn()
      await setup({ onAggregatorChange, onSortChange, onExpandedChange })

      view!.container.querySelector<HTMLButtonElement>('[data-pivot-expand="Science"]')!.click()
      await view!.flush()
      expect(onExpandedChange).toHaveBeenCalledWith(['Science'])
      expect(view!.container.querySelectorAll('tbody tr.pivot-table-row')).toHaveLength(4)

      const select = view!.container.querySelector<HTMLSelectElement>('.pivot-table-agg-select')!
      select.value = 'count'
      select.dispatchEvent(new Event('change', { bubbles: true }))
      await view!.flush()
      expect(onAggregatorChange).toHaveBeenCalledWith('count')
      expect(view!.container.querySelector('tfoot .pivot-table-grand-cell')?.textContent).toBe('5')

      view!.container.querySelector<HTMLButtonElement>('[data-pivot-sort="__total__"]')!.click()
      await view!.flush()
      expect(onSortChange).toHaveBeenCalledWith({ key: '__total__', direction: 'asc' })
      expect(view!.container.querySelector('[role="status"]')?.textContent).toContain('Sorted by Total')
    })

    it('supports controlled aggregator and updates when data changes', async () => {
      const onAggregatorChange = vi.fn()
      await setup({ aggregator: 'sum', onAggregatorChange })
      const select = view!.container.querySelector<HTMLSelectElement>('.pivot-table-agg-select')!
      select.value = 'max'
      select.dispatchEvent(new Event('change', { bubbles: true }))
      await view!.flush()
      expect(onAggregatorChange).toHaveBeenCalledWith('max')
      // Owner has not updated aggregator yet -> still 'sum' (200)
      expect(view!.container.querySelector('tfoot .pivot-table-grand-cell')?.textContent).toBe('200')

      await view!.update({ aggregator: 'max' })
      expect(view!.container.querySelector('tfoot .pivot-table-grand-cell')?.textContent).toBe('60')
    })

    const rowKeys = () => [...view!.container.querySelectorAll<HTMLElement>('tr.pivot-table-row')].map(row => row.dataset.rowKey)
    const cells = (key: string) => [...view!.container.querySelectorAll(`tr[data-row-key="${key}"] td`)].map(cell => cell.textContent)
    const sortBy = async (key: string) => {
      view!.container.querySelector<HTMLElement>(`[data-pivot-sort="${key}"]`)!.click()
      await view!.flush()
    }

    it('writes numbers in the given locale and shows no zero for records without a number', async () => {
      await setup({
        locale: 'uk',
        defaultAggregator: 'min',
        rows: ['faculty'],
        data: [
          { faculty: 'Arts', term: 'Fall', enrolled: 'unknown' },
          { faculty: 'Law', term: 'Fall', enrolled: null },
          { faculty: 'Science', term: 'Fall', enrolled: 1234.5 },
          { faculty: 'Science', term: 'Spring', enrolled: 2000 },
        ],
      })
      expect(cells('Science')).toEqual([1234.5, 2000, 1234.5].map(value => new Intl.NumberFormat('uk').format(value)))
      expect(cells('Arts')).toEqual(['—No value', '—No value', '—No value'])

      // Rows without a value are last in both directions, and keep their order.
      await sortBy('__total__')
      expect(rowKeys()).toEqual(['Science', 'Arts', 'Law'])
      await sortBy('__total__')
      expect(rowKeys()).toEqual(['Science', 'Arts', 'Law'])
    })

    it('totals an average from the records, not from the averages of the groups', async () => {
      await setup({ defaultAggregator: 'avg', rows: ['faculty'] })
      expect(cells('Science')).toEqual(['50', '50', '50'])
      expect(cells('Arts')).toEqual(['30', '20', '25'])
      expect([...view!.container.querySelectorAll('tfoot td')].map(cell => cell.textContent)).toEqual(['43.33', '35', '40'])
    })

    it('keeps rows and focus while sorting, and names the parent of a nested row', async () => {
      await setup({ defaultExpandedKeys: ['Science'] })
      const button = view!.container.querySelector<HTMLElement>('[data-pivot-sort="__total__"]')!
      const science = view!.container.querySelector('tr[data-row-key="Science"]')
      button.focus()
      await sortBy('__total__')
      expect(document.activeElement).toBe(button)
      expect(view!.container.querySelector('tr[data-row-key="Science"]')).toBe(science)
      expect(rowKeys()[0]).toBe('Arts')
      expect(view!.container.querySelector('tr[data-row-key="Science\u001fMath"] th')?.textContent).toBe('Science: Math')
      expect(button.closest('th')?.getAttribute('aria-sort')).toBe('ascending')
    })

    it('counts all rows for assistive technology and follows the scroll position of a long table', async () => {
      const records = (count: number) => Array.from({ length: count }, (_, index) => ({ group: `G${String(index).padStart(3, '0')}`, amount: 1 }))
      await setup({ rows: ['group'], columns: undefined, valueField: 'amount', data: records(300) })
      const wrapper = view!.container.querySelector<HTMLElement>('.pivot-table-wrapper')!
      expect(view!.container.querySelector('table')?.getAttribute('aria-rowcount')).toBe('302')
      expect(view!.container.querySelector('thead tr')?.getAttribute('aria-rowindex')).toBe('1')
      expect(view!.container.querySelector('tfoot tr')?.getAttribute('aria-rowindex')).toBe('302')

      wrapper.scrollTop = 300 * 36
      wrapper.dispatchEvent(new Event('scroll'))
      await view!.flush()
      expect(rowKeys().at(-1)).toBe('G299')
      expect(view!.container.querySelector('tr[data-row-key="G299"]')?.getAttribute('aria-rowindex')).toBe('301')

      // A filter makes the table shorter than the scroll position.
      await view!.update({ data: records(120) })
      expect(rowKeys().at(-1)).toBe('G119')
      expect(view!.container.querySelector('.pivot-table-wrapper')).toBe(wrapper)
    })

    it('makes cells pressable only when asked to', async () => {
      const onCellSelect = vi.fn()
      await setup({ rows: ['faculty'], selectableCells: true, onCellSelect })
      const cell = view!.container.querySelector<HTMLElement>('tr[data-row-key="Arts"] .pivot-table-cell-btn')!
      expect(cell.getAttribute('aria-label')).toBe('Arts, Fall: 30')
      cell.click()
      await view!.flush()
      expect(onCellSelect).toHaveBeenCalledWith({ rowKey: 'Arts', rowPath: ['Arts'], columnKey: 'Fall', value: 30, count: 1 })
      await view!.update({ selectableCells: false })
      expect(view!.container.querySelector('.pivot-table-cell-btn')).toBeNull()
    })
  })
}
