import { afterEach, describe, expect, it, vi } from 'vitest'
import { computePivot, computePivotWindow, flattenPivotRows, PivotTableController } from '../pivot-table.js'
import type { PivotTableOptions } from '../pivot-table.js'

const enrollmentData = [
  { faculty: 'Інформатика', department: 'ШІ', semester: 'Осінь', students: 120 },
  { faculty: 'Інформатика', department: 'ПЗ', semester: 'Осінь', students: 180 },
  { faculty: 'Інформатика', department: 'ШІ', semester: 'Весна', students: 110 },
  { faculty: 'Математика', department: 'Алгебра', semester: 'Осінь', students: 90 },
  { faculty: 'Математика', department: 'Алгебра', semester: 'Весна', students: 85 },
  { faculty: 'Математика', department: 'Геометрія', semester: 'Весна', students: Number.NaN },
]

afterEach(() => {
  document.body.replaceChildren()
})

describe('PivotTable aggregation engine', () => {
  it('computes hierarchical row subtotals, column totals, and grand total safely with NaN/missing values', () => {
    const model = computePivot(enrollmentData, {
      rows: ['faculty', 'department'],
      columns: ['semester'],
      valueField: 'students',
      aggregator: 'sum',
    })
    expect(model.columnKeys).toEqual(['Весна', 'Осінь'])
    expect(model.grandTotal).toBe(585)
    expect(model.columnTotals.get('Осінь')?.value).toBe(390)
    expect(model.columnTotals.get('Весна')?.value).toBe(195)

    const cs = model.roots.find(r => r.label === 'Інформатика')!
    expect(cs.total).toBe(410)
    expect(cs.children).toHaveLength(2)
    expect(cs.cells.get('Осінь')?.value).toBe(300)

    // Average ignores NaN without poisoning the mean
    const avgModel = computePivot(enrollmentData, {
      rows: ['faculty'],
      columns: ['semester'],
      valueField: 'students',
      aggregator: 'avg',
    })
    const math = avgModel.roots.find(r => r.label === 'Математика')!
    expect(math.cells.get('Весна')?.value).toBe(85)
    expect(math.total).toBe(87.5)

    // Count includes all records
    const countModel = computePivot(enrollmentData, {
      rows: ['faculty'],
      columns: ['semester'],
      aggregator: 'count',
    })
    expect(countModel.grandTotal).toBe(6)
  })

  it('aggregates 10,000 records and virtualizes 500+ pivot rows cleanly', () => {
    const bigData = Array.from({ length: 10_000 }, (_, i) => ({
      group: `Group ${String(i % 500).padStart(3, '0')}`,
      quarter: `Q${(i % 4) + 1}`,
      amount: (i % 10) + 1,
    }))
    const model = computePivot(bigData, {
      rows: ['group'],
      columns: ['quarter'],
      valueField: 'amount',
      aggregator: 'sum',
    })
    expect(model.roots).toHaveLength(500)
    expect(model.columnKeys).toEqual(['Q1', 'Q2', 'Q3', 'Q4'])
    expect(model.grandTotal).toBe(55_000)

    const flat = flattenPivotRows(model.roots, new Set())
    const win = computePivotWindow(flat.length, 360, 360, 36, 4)
    expect(win.start).toBe(6)
    expect(win.end).toBe(24)
    expect(win.topSpacer).toBe(6 * 36)
    expect(win.bottomSpacer).toBe((500 - 24) * 36)
  })

  it('handles empty data cleanly', () => {
    const empty = computePivot([], { rows: ['faculty'], columns: ['semester'], valueField: 'students' })
    expect(empty.roots).toEqual([])
    expect(empty.grandTotal).toBe(0)
  })
})

describe('PivotTableController', () => {
  it('renders virtualized rows for large datasets and supports sorting, aggregator switching, and row expansion', () => {
    const root = document.createElement('section')
    root.className = 'pivot-table'
    document.body.append(root)

    const onSortChange = vi.fn()
    const onAggregatorChange = vi.fn()
    const onCellSelect = vi.fn()

    let opts: PivotTableOptions = {
      data: enrollmentData,
      rows: ['faculty', 'department'],
      columns: ['semester'],
      valueField: 'students',
      onSortChange,
      onAggregatorChange,
      onCellSelect,
    }
    const controller = new PivotTableController(root, () => opts)
    controller.connect()

    expect(root.querySelectorAll('tbody tr.pivot-table-row')).toHaveLength(2)
    expect(root.querySelector('tfoot .pivot-table-grand-cell')?.textContent).toBe('585')

    // Expand first faculty row to reveal departments
    root.querySelector<HTMLButtonElement>('[data-pivot-expand="Інформатика"]')!.click()
    expect(root.querySelectorAll('tbody tr.pivot-table-row')).toHaveLength(4)

    // Switch aggregator to count
    const select = root.querySelector<HTMLSelectElement>('.pivot-table-agg-select')!
    select.value = 'count'
    select.dispatchEvent(new Event('change', { bubbles: true }))
    expect(onAggregatorChange).toHaveBeenCalledWith('count')
    expect(root.querySelector('tfoot .pivot-table-grand-cell')?.textContent).toBe('6')

    // Sort by Total
    root.querySelector<HTMLButtonElement>('[data-pivot-sort="__total__"]')!.click()
    expect(onSortChange).toHaveBeenCalledWith({ key: '__total__', direction: 'asc' })

    // Select a cell
    root.querySelector<HTMLButtonElement>('.pivot-table-cell-btn')!.click()
    expect(onCellSelect).toHaveBeenCalledTimes(1)

    // Large dataset activates virtualization automatically (> 100 rows)
    const manyRows = Array.from({ length: 300 }, (_, i) => ({
      group: `Row ${i}`,
      period: '2026',
      val: 10,
    }))
    opts = { data: manyRows, rows: ['group'], columns: ['period'], valueField: 'val' }
    controller.sync()
    expect(root.querySelector('.pivot-table-wrapper')?.getAttribute('data-virtualized')).toBe('true')
    const renderedRows = root.querySelectorAll('tbody tr.pivot-table-row').length
    expect(renderedRows).toBeGreaterThan(0)
    expect(renderedRows).toBeLessThan(50)

    controller.disconnect()
  })
})
