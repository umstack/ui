// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { calendarHeatmapView, heatmapView } from '../heatmap.js'
import { sparklineView } from '../sparkline.js'
import type { CalendarHeatmapOptions } from '../heatmap.js'
import type { ChartValue } from '../chart.js'

const kinds = (marks: { kind: string }[]) => marks.map(({ kind }) => kind)
const boxes = (d: string | undefined) => d?.match(/M/g)?.length ?? 0

describe('sparklineView', () => {
  const line = (values: ChartValue[], rest = {}) => sparklineView({ label: 'Visits', values, ...rest })

  it('breaks the line at a gap, keeps a lone value visible, and marks the last known value', () => {
    const view = line([0, 10, null, 5, NaN])
    expect(view.marks.map(({ kind, d }) => [kind, d])).toEqual([
      ['line', 'M3 21L26.5 3'],
      ['dot', 'M73.5 12h0'],
    ])
    expect(view.imageLabel).toBe('Visits. Trend of 5 values from 0 to 10, first 0, last 5, 2 values without data')
  })

  it('draws zero as a neutral stub, a tiny value as a colored one, and nothing for a missing value', () => {
    const { marks } = line([0, null, 1, 1000], { variant: 'bar', color: 3 })
    expect(marks.map(({ kind, color, d }) => [kind, color, boxes(d)])).toEqual([['zero', '3', 1], ['bar', '3', 2]])
    expect(marks[1]!.d).toContain('V22.5')
  })

  it('draws negative bars below the baseline and shares a scale through min and max', () => {
    expect(line([10, -10], { variant: 'bar' }).marks[0]!.d).toBe('M6.25 12H43.75V0H6.25ZM56.25 12H93.75V24H56.25Z')
    expect(line([5, 5], { min: 0, max: 10 }).marks[0]!.d).toBe('M3 12L97 12')
    // Data outside the bounds widens the scale instead of leaving the drawing.
    expect(line([0, 20], { min: 0, max: 10 }).marks[0]!.d).toBe('M3 21L97 3')
  })

  it('stays finite for flat, single, extreme, and empty data', () => {
    for (const values of [[4, 4], [4], [0], [-1e308 * 1.7, 1e308 * 1.7], [1e-320, 0]]) {
      for (const variant of ['line', 'bar'] as const) {
        expect(line(values, { variant }).marks.map(({ d }) => d).join()).not.toMatch(/NaN|Infinity|^$/)
      }
    }
    const empty = line([null, null])
    expect([empty.marks, empty.empty, empty.imageLabel]).toEqual([[], 'No data', 'Visits. No data to display'])
  })

  it('offers a data table on request', () => {
    expect(line([1]).table).toBeUndefined()
    expect(line([1200, null], { dataTable: true, categories: ['Mon'] }).table).toEqual({
      caption: 'Visits', columns: ['Category', 'Value'],
      rows: [{ key: '0', header: 'Mon', cells: ['1,200'] }, { key: '1', header: '2', cells: ['No data'] }],
    })
  })
})

describe('heatmapView', () => {
  const map = (values: ChartValue[][], rest = {}) =>
    heatmapView({ label: 'Load', rows: ['Mon', 'Tue'], columns: ['08:00', '10:00', '12:00'], values, ...rest }, 'x')
  const legend = (values: ChartValue[][], rest = {}) => map(values, rest).legend.map(({ label }) => label)
  const load = [[0, 12, 37], [4, null, 0]]

  it('separates missing, zero, and small values in the drawing, legend, readout, and table', () => {
    const view = map(load)
    expect(view.marks.map(({ kind, level, d }) => [kind, level, kind === 'missing' ? boxes(d) / 2 : boxes(d)])).toEqual([
      ['zero', undefined, 2], ['cell', 1, 1], ['cell', 3, 1], ['cell', 6, 1], ['missing', undefined, 1],
    ])
    expect(view.legend.map(({ label, marks }) => [label, marks[0]!.kind])).toEqual([
      ['0', 'zero'], ['1–10', 'cell'], ['11–20', 'cell'], ['21–30', 'cell'], ['31–40', 'cell'], ['No data', 'missing'],
    ])
    expect(view.imageLabel).toBe('Load. Heatmap with 2 rows and 3 columns, values from 0 to 37, 1 cell without data')
    expect([0, 4].map(index => view.point(index).valueText)).toEqual(['Mon, 08:00: 0', 'Tue, 10:00: No data'])
    expect(view.table).toEqual({
      caption: 'Load', columns: ['Category', '08:00', '10:00', '12:00'],
      rows: [{ key: '0', header: 'Mon', cells: ['0', '12', '37'] }, { key: '1', header: 'Tue', cells: ['4', 'No data', '0'] }],
    })
  })

  it('labels steps without gaps or overlap for each kind of data', () => {
    const full = (row: ChartValue[], rest = {}) => legend([row, row], rest)
    expect(full([1, 2, 3])).toEqual(['1', '2', '3'])
    expect(full([0, 0, 0])).toEqual(['0'])
    expect(full([7, 7, 7])).toEqual(['7'])
    expect(full([0.5, 1, 2])).toEqual(['0.5–1', '1–1.5', '1.5–2'])
    expect(full([-20, 0, 20])).toEqual(['-20 – -10', '-9 – 0', '1–10', '11–20'])
    expect(full([3, 5, 8], { min: 0, max: 50 })).toEqual(['0', '1–10', '11–20', '21–30', '31–40', '41–50'])
  })

  it('puts every value in a step whose bounds contain it', () => {
    for (const sample of [[0, 1, 2, 3, 12], [1, 37, 99], [80, 81, 95], [-7, -1, 0, 6], [10_000, 25_000, 0]]) {
      const view = map([sample])
      const bounds = view.legend.map(({ label }) => label.replaceAll(',', '').split(/(?<=\d) ?– ?/).map(Number))
      sample.forEach((value, index) => {
        const mark = view.point(index).rows[0]!.marks[0]!
        const [from, to = from] = bounds[view.legend.findIndex(({ marks }) => marks[0]!.key === mark.key)]!
        expect(value >= from! && value <= to!, `${value} in ${from}..${to}`).toBe(true)
      })
    }
  })

  it('moves by row and column and stops at the edges', () => {
    const view = map(load)
    const move = (index: number, key: string, toEdge = false) => view.move!(index, key, toEdge)
    expect(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].map(key => move(1, key)))
      .toEqual([0, 2, 1, 4, 0, 2, 1, 4])
    expect([move(2, 'ArrowRight'), move(3, 'ArrowLeft'), move(4, 'ArrowDown'), move(4, 'Home', true), move(1, 'End', true)]).toEqual([2, 3, 4, 0, 5])
    expect(move(1, 'Tab')).toBeUndefined()
  })

  it('finds the cell under the pointer in the same place where it is drawn', () => {
    const view = map(load)
    for (let index = 0; index < 6; index++) {
      const [x, y] = /^M([\d.]+) ([\d.]+)/.exec(view.point(index).marks[0]!.d)!.slice(1).map(Number)
      expect(view.indexAt(x! + 3, y! + 3)).toBe(index)
    }
    expect([view.indexAt(1, 40), view.indexAt(300, 5), view.indexAt(300, 500)]).toEqual([undefined, undefined, undefined])
  })

  it('numbers unnamed rows and columns and handles empty data', () => {
    expect(map([[1], [2], [3, 4, 5, 6]]).table!.rows[2]).toEqual({ key: '2', header: '3', cells: ['3', '4', '5', '6'] })
    const empty = heatmapView({ label: 'Load', rows: [], columns: [], values: [] }, 'x')
    expect([empty.count, empty.lastIndex, empty.empty, empty.table, empty.marks]).toEqual([0, 0, 'No data to display', undefined, []])
    expect(empty.move!(0, 'ArrowRight', false)).toBeUndefined()
    expect(map([[null, null]]).empty).toBe('No data to display')
  })
})

describe('calendarHeatmapView', () => {
  const calendar = (options: Partial<CalendarHeatmapOptions> = {}) => calendarHeatmapView({
    label: 'Visits', items: [{ date: '2026-03-13', value: 4 }, { date: '2026-03-14', value: 0 }], ...options,
  }, 'x')
  const spot = (view: ReturnType<typeof calendar>, index: number) => {
    const point = view.point(index)
    return /^M([\d.]+) ([\d.]+)/.exec(point.marks[0]!.d)!.slice(1).map(Number) as [number, number]
  }

  it('shows the whole year of the data, with absent days as missing', () => {
    const view = calendar()
    expect(view.count).toBe(365)
    expect(view.imageLabel).toBe('Visits. Calendar heatmap from January 1, 2026 to December 31, 2026, values from 0 to 4, 363 days without data')
    expect([71, 72, 73].map(index => view.point(index).valueText)).toEqual([
      'Friday, March 13, 2026: 4', 'Saturday, March 14, 2026: 0', 'Sunday, March 15, 2026: No data',
    ])
    expect(view.table!.rows).toHaveLength(365)
    expect(view.table!.columns).toEqual(['Date', 'Value'])
    expect(calendar({ year: 2028, items: [{ date: '2028-02-29', value: 1 }] }).count).toBe(366)
  })

  it('starts the week by locale or prop', () => {
    // 1 January 2026 is a Thursday: fifth row from Sunday, fourth from Monday.
    const row = (options: Partial<CalendarHeatmapOptions>) => Math.floor((spot(calendar(options), 0)[1] - 22) / 14)
    expect([row({}), row({ locale: 'uk' }), row({ firstDayOfWeek: 'mon' }), row({ firstDayOfWeek: 'thu' })]).toEqual([4, 3, 3, 0])
    expect(calendar({ firstDayOfWeek: 'mon' }).axis.slice(0, 4).map(({ text }) => text)).toEqual(['Mon', 'Wed', 'Fri', 'Sun'])
  })

  it('shows a range across years and skips dates that do not exist', () => {
    const view = calendar({ start: '2025-09-01', end: '2026-06-30', items: [{ date: '2026-02-30', value: 9 }, { date: '2025-09-01', value: 1 }, { date: 'x', value: 5 }] })
    expect(view.count).toBe(303)
    expect(view.imageLabel).toContain('values from 1 to 1, 302 days without data')
    expect(view.axis.filter(({ anchor }) => anchor === 'start').map(({ text }) => text)).toEqual(['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'])
    expect(calendar({ start: '2026-05-01', end: '2026-04-01' }).count).toBe(0)
    expect(calendar({ start: '1900-01-01', end: '2026-12-31' }).table!.rows).toHaveLength(731)
    expect(calendar({ items: [] }).empty).toBe('No data to display')
  })

  it('moves by day, week, and month within the range', () => {
    const view = calendar({ firstDayOfWeek: 'mon' })
    const move = (index: number, key: string, toEdge = false) => view.move!(index, key, toEdge)
    // 31 January is a Saturday.
    expect(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageDown', 'PageUp'].map(key => move(30, key)))
      .toEqual([29, 31, 23, 37, 25, 31, 58, 0])
    expect([move(3, 'ArrowLeft'), move(364, 'ArrowRight'), move(0, 'ArrowUp'), move(30, 'Home', true), move(30, 'End', true)]).toEqual([3, 364, 0, 0, 364])
  })

  it('finds the day under the pointer and nothing outside the range', () => {
    const view = calendar()
    for (const index of [0, 3, 180, 364]) {
      const [x, y] = spot(view, index)
      expect(view.indexAt(x + 2, y + 2)).toBe(index)
    }
    const [x] = spot(view, 0)
    expect(view.indexAt(x + 2, 24)).toBeUndefined()
  })

  it('draws a year with a handful of elements at any width', () => {
    for (const width of [undefined, 280, 1400]) {
      const view = calendarHeatmapView({ label: 'Visits', year: 2026, items: Array.from({ length: 200 }, (_, index) => ({ date: new Date(Date.UTC(2026, 0, index + 1)).toISOString().slice(0, 10), value: index })) }, 'x', width)
      expect(kinds(view.marks)).toEqual(['zero', 'cell', 'cell', 'cell', 'cell', 'missing'])
      expect(view.height).toBe(124)
      const months = view.axis.filter(({ anchor }) => anchor === 'start')
      expect(months[0]!.text).toBe('Jan')
      expect(months.length).toBeGreaterThan(5)
    }
  })
})
