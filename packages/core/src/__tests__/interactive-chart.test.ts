import { describe, expect, it } from 'vitest'
import { barChartView, comboChartView, donutChartView, lineChartView } from '../chart.js'
import { interactiveChartView } from '../interactive-chart.js'
import type { InteractiveChartOptions } from '../interactive-chart.js'

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct']
const base: InteractiveChartOptions = {
  label: 'Applications',
  categories: months,
  series: [
    { name: 'Day', values: [10, 20, 30, 40, 50, 60, 70, 80, 90, 95] },
    { name: 'Evening', values: [5, 5, 5, 5, 5, 5, 5, 5, 5, null] },
  ],
  zoomable: true,
  exportable: true,
}
const half = (x: number) => ({ x, y: 0, scaleX: 2, scaleY: 1 })
const names = (view: ReturnType<typeof interactiveChartView>) => view.axis.map(({ text }) => text).filter(text => months.includes(text))
const ticks = (view: ReturnType<typeof interactiveChartView>) => view.axis.filter(({ anchor }) => anchor === 'end').map(({ text }) => text)

describe('interactiveChartView', () => {
  it('draws the same chart as the component without controls', () => {
    const { marks, axis, legend, table, imageLabel } = interactiveChartView(base, 'a')
    const { zoomable, exportable, ...plain } = base
    expect({ marks, axis, legend, table, imageLabel }).toEqual((({ marks, axis, legend, table, imageLabel }) =>
      ({ marks, axis, legend, table, imageLabel }))(lineChartView(plain as never, 'a')))
    expect(interactiveChartView({ ...base, type: 'bar', layout: 'percent' }, 'a').marks)
      .toEqual(barChartView({ ...plain, layout: 'percent' } as never, 'a').marks)
    const donut = { label: 'Forms', items: [{ label: 'Day', value: 3 }, { label: 'Evening', value: 1 }] }
    const ring = interactiveChartView({ ...donut, type: 'donut', zoomable: true }, 'a')
    expect(ring.marks).toEqual(donutChartView(donut, 'a').marks)
    // A ring has no axis to move along.
    expect(ring.toolbar.zoomable).toBe(false)
    expect(ring.csv).toEqual({ columns: ['Category', 'Value', 'Share'], rows: [['Day', 3, 0.75], ['Evening', 1, 0.25]] })
  })

  it('shows a part of the categories on the same value axis, and still describes the whole chart', () => {
    for (const type of ['line', 'bar', 'area', 'combo'] as const) {
      const whole = interactiveChartView({ ...base, type }, 'a')
      const part = interactiveChartView({ ...base, type }, 'a', undefined, half(0))
      expect(names(part)).toEqual(type === 'line' || type === 'area' ? months.slice(0, 6) : months.slice(0, 5))
      // 95 lies outside, but the axis still reaches it, so moving never rescales the values.
      expect(ticks(part)).toEqual(ticks(whole))
      expect(part.table).toEqual(whole.table)
      expect(part.imageLabel).toBe(whole.imageLabel)
      expect(part.count).toBe(10)
    }
  })

  it('keeps the range of an axis that starts above zero, whatever part is visible', () => {
    const options: InteractiveChartOptions = { ...base, zeroBaseline: false, series: [{ name: 'Day', values: [9, 12, 17, 23, 31, 44, 58, 70, 88, 101] }] }
    const whole = ticks(interactiveChartView(options, 'a'))
    for (const x of [0, 0.25, 0.5]) expect(ticks(interactiveChartView(options, 'a', undefined, half(x)))).toEqual(whole)
  })

  it('keeps both axes of a combo chart', () => {
    const options: InteractiveChartOptions = {
      ...base,
      type: 'combo',
      series: [
        { name: 'Requests', values: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000] },
        { name: 'Errors, %', type: 'line', axis: 'secondary', values: [9, 8, 7, 6, 5, 4, 3, 2, 1, 0.5] },
      ],
    }
    const { zoomable, exportable, type, ...plain } = options
    const texts = (axis: { key: string; text: string }[]) => axis.filter(({ key }) => /^(?:primary|secondary)/.test(key)).map(({ text }) => text)
    expect(texts(interactiveChartView(options, 'a', undefined, half(0.5)).axis)).toEqual(texts(comboChartView(plain as never, 'a').axis))
    expect(interactiveChartView(options, 'a').csv!.columns[2]).toContain('Errors, %')
  })

  it('reads and points at categories by their place in the whole chart', () => {
    const part = interactiveChartView({ ...base, type: 'bar' }, 'a', 640, half(0.5))
    expect(names(part)).toEqual(months.slice(5))
    expect(part.indexAt(part.zoomArea!.left + 2, 50)).toBe(5)
    expect(part.indexAt(part.zoomArea!.right - 2, 50)).toBe(9)
    expect(part.point(5).title).toBe('Jun')
    // Outside the visible part the words stay right, for the keyboard that is about to go there.
    expect(part.point(1).valueText).toBe('Feb: Day 20, Evening 5')
    expect([part.isShown!(1), part.isShown!(5)]).toEqual([false, true])
  })

  it('keeps the axis where the visible part holds only gaps', () => {
    const options: InteractiveChartOptions = { ...base, series: [{ name: 'Day', values: [null, null, null, null, null, null, 7, 8, 9, 10] }] }
    const part = interactiveChartView(options, 'a', undefined, half(0))
    expect(part.empty).toBe('No data')
    expect(part.grid).toEqual(interactiveChartView(options, 'a').grid)
    expect(part.point(1).valueText).toBe('Feb: No data')
  })

  it('exports raw values of the current and the previous period', () => {
    const csv = interactiveChartView({
      ...base,
      series: [{ name: 'Day', values: [1234.5, null] }, { name: 'Evening', values: [1, 2] }],
      categories: ['2026', '2027'],
      comparison: { label: 'Year before', categories: ['2025', '2026'], series: [{ name: 'Day', values: [1000, 7] }] },
      targets: [{ label: 'Plan', value: 1500 }],
    }, 'a').csv!
    expect(csv.columns).toHaveLength(5)
    expect(csv.columns[0]).toBe('Category')
    expect(csv.columns[1]).toBe('Year before')
    expect(csv.columns[2]).toBe('Day')
    expect(csv.columns[4]).toBe('Evening')
    expect(csv.rows).toEqual([['2026', '2025', 1234.5, 1000, 1], ['2027', '2026', null, 7, 2]])
  })

  it('takes labels for the chart and for its controls', () => {
    const view = interactiveChartView({ ...base, labels: { zoomIn: 'Збільшити', dataTable: 'Таблиця' } }, 'a')
    expect(view.toolbar.labels.zoomIn).toBe('Збільшити')
    expect(view.toolbar.labels.zoomOut).toBe('Zoom out')
    expect(view.tableLabel).toBe('Таблиця')
  })

  it('survives missing data', () => {
    for (const type of ['line', 'bar', 'area', 'combo', 'donut'] as const) {
      const view = interactiveChartView({ label: 'Nothing', type, zoomable: true, exportable: true }, 'a', undefined, half(0.5))
      expect(view.empty).toBe('No data to display')
      expect(view.count).toBe(0)
      expect(view.csv).toBeUndefined()
    }
  })
})
