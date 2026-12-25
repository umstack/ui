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
  })
}
