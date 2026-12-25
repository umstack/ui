import { describe, expect, it } from 'vitest'
import { barChartView, chartTicks, donutChartView, lineChartView } from '../chart.js'
import type { ChartView } from '../chart.js'

const marks = (view: ChartView, kind: string) => view.marks.filter(mark => mark.kind === kind)
const numbers = (view: ChartView) => [...view.marks, ...view.grid, ...view.legend.flatMap(key => key.marks)].map(({ d }) => d).join(' ')
const ticks = (view: ChartView) => view.axis.filter(({ anchor }) => anchor === 'end').map(({ text }) => text)
const names = (view: ChartView) => view.axis.filter(({ anchor }) => anchor === 'middle')

const sales = {
  label: 'Sales',
  categories: ['Q1', 'Q2', 'Q3'],
  series: [{ name: 'Online', values: [10, 20, 30] }, { name: 'Store', values: [5, -15, null] }],
}

describe('chart axis', () => {
  it('rounds bounds and steps, including negative and fractional data', () => {
    expect(chartTicks(0, 30, 5).values).toEqual([0, 10, 20, 30])
    expect(chartTicks(-15, 30, 5).values).toEqual([-20, -10, 0, 10, 20, 30])
    expect(chartTicks(0, 0.3, 3).values).toEqual([0, 0.1, 0.2, 0.3])
  })

  it('opens an axis around a single value', () => {
    expect(chartTicks(0, 0, 5).values).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1])
    const around = chartTicks(-8, -8, 5).values
    expect(around[0]).toBeLessThan(-8)
    expect(around.at(-1)).toBeGreaterThan(-8)
  })

  it('formats ticks with the decimals of their step and shortens large numbers', () => {
    const view = (values: number[], zeroBaseline = true) => lineChartView({
      label: 'Load', categories: values.map(String), series: [{ name: 'Load', values }], zeroBaseline,
    }, 'a')
    expect(ticks(view([0.0004, 0.001]))).toContain('0.0002')
    expect(ticks(view([20_000]))).toEqual(['0', '5K', '10K', '15K', '20K'])
    expect(ticks(view([100_000, 100_400], false))).toContain('100.1K')
  })

  it('stays finite for the largest, smallest, and non-finite numbers', () => {
    for (const values of [[Number.MAX_VALUE, -Number.MAX_VALUE], [Number.MIN_VALUE, 0], [NaN, Infinity, 3], [1e17, 1e17 + 16]]) {
      for (const zeroBaseline of [true, false]) {
        const view = lineChartView({ label: 'Edge', categories: [], series: [{ name: 'Edge', values }], zeroBaseline }, 'a')
        expect(numbers(view)).not.toMatch(/NaN|Infinity/)
        expect(view.grid.length).toBeLessThan(20)
      }
    }
  })
})

describe('line chart', () => {
  it('breaks the line at missing values and keeps an isolated point visible', () => {
    const view = lineChartView({
      label: 'Visits', categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      series: [{ name: 'Visits', values: [1, 2, null, 4, undefined] }],
    }, 'a')
    expect(marks(view, 'line')[0]!.d.match(/M/g)).toHaveLength(2)
    expect(marks(view, 'marker')[0]!.d.match(/M/g)).toHaveLength(3)
    expect(view.point(2).valueText).toBe('Wed: No data')
    expect(view.point(2).marks).toEqual([])
  })

  it('thins markers on a dense line without losing an isolated point', () => {
    const values = Array.from({ length: 300 }, (_, index) => (index === 100 || index === 102 ? null : index))
    const view = lineChartView({ label: 'Dense', categories: values.map((_, index) => `${index}`), series: [{ name: 'Dense', values }] }, 'a')
    const markers = marks(view, 'marker')[0]!.d.match(/M/g)!.length
    expect(markers).toBeLessThan(25)
    const isolated = view.point(101).left
    expect(isolated).toBe(`${Math.round((Number(/M([\d.]+)/.exec(view.point(101).highlight)![1]) / view.width) * 10000) / 100}%`)
    expect(names(view).length).toBeLessThan(30)
  })

  it('centers one point and reports the nearest category for a pointer', () => {
    const one = lineChartView({ label: 'One', categories: ['Now'], series: [{ name: 'One', values: [7] }] }, 'a')
    expect(one.count).toBe(1)
    expect(one.indexAt(0, 0)).toBe(0)
    expect(marks(one, 'marker')).toHaveLength(1)
    const view = lineChartView(sales, 'a', 400)
    expect(view.indexAt(399, 0)).toBe(2)
    expect(view.indexAt(200, 0)).toBe(1)
    expect(view.indexAt(401, 0)).toBeUndefined()
  })

  it('fits the axis to the data only when asked', () => {
    const options = { label: 'Temp', categories: ['a', 'b'], series: [{ name: 'Temp', values: [36.6, 38.9] }] }
    expect(ticks(lineChartView(options, 'a'))[0]).toBe('0')
    expect(Number(ticks(lineChartView({ ...options, zeroBaseline: false }, 'a'))[0])).toBeGreaterThan(30)
  })
})

describe('bar chart', () => {
  it('draws negative values below the zero baseline', () => {
    const view = barChartView({ label: 'Balance', categories: ['a', 'b'], series: [{ name: 'Balance', values: [10, -10] }] }, 'a')
    const baseline = view.grid.find(line => line.baseline)!.d.match(/ ([\d.]+)H/)![1]
    const [up, down] = marks(view, 'bar')[0]!.d.split('Z')
    expect(up).toContain(` ${baseline}V`)
    expect(down).toContain(` ${baseline}V`)
    const end = (path: string) => Number(path.match(/V([\d.]+)/)![1])
    expect(end(up!)).toBeLessThan(Number(baseline))
    expect(end(down!)).toBeGreaterThan(Number(baseline))
  })

  it('keeps zero values in the readout and the table without drawing a bar', () => {
    const view = barChartView({ label: 'Zero', categories: ['a'], series: [{ name: 'Zero', values: [0] }] }, 'a')
    expect(view.marks).toEqual([])
    expect(view.point(0).valueText).toBe('a: 0')
    expect(view.empty).toBeUndefined()
  })

  it('separates series by texture as well as color, with matching legend keys', () => {
    const view = barChartView(sales, 'a')
    const texture = marks(view, 'texture')
    expect(texture).toHaveLength(1)
    expect(view.patterns).toHaveLength(1)
    expect(texture[0]!.fill).toBe(`url(#${view.patterns[0]!.id})`)
    expect(view.legend[1]!.marks.at(-1)!.fill).toBe(texture[0]!.fill)
  })

  it('makes texture references safe for framework-generated ids', () => {
    expect(barChartView(sales, '«r1»:0').patterns[0]!.id).toMatch(/^[\w-]+$/)
  })
})

describe('series identity', () => {
  it('keeps an assigned color and never repeats the palette', () => {
    const series = Array.from({ length: 10 }, (_, index) => ({ name: `S${index}`, values: [index + 1] }))
    const view = lineChartView({ label: 'Many', categories: ['a'], series }, 'a')
    expect(marks(view, 'marker').map(({ color }) => color)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', 'other', 'other'])
    const [, second] = marks(lineChartView({ label: 'x', categories: ['a'], series: [{ name: 'B', values: [1], color: 2 }] }, 'a'), 'line')
    expect(second).toBeUndefined()
    expect(marks(lineChartView({ label: 'x', categories: ['a'], series: [{ name: 'B', values: [1], color: 2 }] }, 'a'), 'marker')[0]!.color).toBe('2')
    // Untyped data, for example a JSON attribute, falls back to the position.
    expect(marks(lineChartView({ label: 'x', categories: ['a'], series: [{ name: 'B', values: [1], color: 99 as 1 }] }, 'a'), 'marker')[0]!.color).toBe('1')
  })
})

describe('distinct identities', () => {
  const shapes = (count: number, colors: Record<number, 1 | 2> = {}) => barChartView({
    label: 'x', categories: ['a'],
    series: Array.from({ length: count }, (_, index) => ({ name: `S${index}`, values: [1], color: colors[index] })),
  }, 'a').legend.map(({ marks }) => marks[1]?.fill ?? 'solid')
  const markers = (count: number) => lineChartView({
    label: 'x', categories: ['a'], series: Array.from({ length: count }, (_, index) => ({ name: `S${index}`, values: [1] })),
  }, 'a').legend.map(({ marks }) => marks[1]!.d)

  it('gives sixteen series different textures and marker shapes, because forced colors hide the palette', () => {
    expect(new Set(shapes(16)).size).toBe(16)
    expect(new Set(markers(16)).size).toBe(16)
  })

  it('moves an automatic series off an assigned color and separates repeated colors by shape', () => {
    const colors = (assigned: (1 | 2 | undefined)[]) => barChartView({
      label: 'x', categories: ['a'], series: assigned.map((color, index) => ({ name: `S${index}`, values: [1], color })),
    }, 'a').legend.map(({ marks }) => marks[0]!.color)
    expect(colors([undefined, 1, undefined])).toEqual(['2', '1', '3'])
    expect(colors([1, 1])).toEqual(['1', '1'])
    expect(new Set(shapes(3, { 0: 1, 1: 1 })).size).toBe(3)
  })
})

describe('category names', () => {
  it('keeps several names when the first one is moved inside the plot', () => {
    const long = ['Faculty of Computer Science', 'Faculty of Economics', 'Institute of International Relations', 'Law']
    expect(names(barChartView({ label: 'Long', categories: long, series: [{ name: 'x', values: [1, 2, 3, 4] }] }, 'a', 360)).length).toBeGreaterThan(1)
    const days = Array.from({ length: 60 }, (_, index) => `Day ${index + 1}`)
    const shown = names(lineChartView({ label: 'Days', categories: days, series: [{ name: 'x', values: days.map(() => 1) }] }, 'a')).map(({ key }) => Number(key))
    const [first, second, third] = shown
    expect(second! - first!).toBe(third! - second!)
  })

  it('skips and shortens long names inside the plot', () => {
    const categories = Array.from({ length: 12 }, (_, index) => `A very long department name number ${index}`)
    const view = barChartView({ label: 'Long', categories, series: [{ name: 'Long', values: categories.map(() => 1) }] }, 'a', 320)
    const shown = names(view)
    expect(shown.length).toBeGreaterThan(1)
    expect(shown.length).toBeLessThan(12)
    shown.forEach(({ x, text }, index) => {
      expect(text.endsWith('…')).toBe(true)
      const half = text.length * 3.3
      expect(x + half).toBeLessThanOrEqual(view.width)
      const next = shown[index + 1]
      if (next) expect(x + half).toBeLessThan(next.x - next.text.length * 3.3 + 1)
    })
    expect(view.point(3).title).toBe(categories[3])
    expect(view.table!.rows[3]!.header).toBe(categories[3])
  })

  it('numbers values that have no category', () => {
    const view = barChartView({ label: 'Extra', categories: ['a'], series: [{ name: 'Extra', values: [1, 2] }] }, 'a')
    expect(view.table!.rows.map(({ header }) => header)).toEqual(['a', '2'])
  })
})

describe('donut chart', () => {
  const items = [{ label: 'Rent', value: 60 }, { label: 'Food', value: 20 }, { label: 'Refund', value: -10 }, { label: 'Other', value: null }, { label: 'Fun', value: 20 }]

  it('shares the total between positive values and still lists the others', () => {
    const view = donutChartView({ label: 'Budget', items }, 'a')
    expect(marks(view, 'slice')).toHaveLength(3)
    expect(view.center).toEqual({ label: 'Total', value: '100' })
    expect(view.table!.rows.map(({ cells }) => cells)).toEqual([['60', '60%'], ['20', '20%'], ['-10', '–'], ['No data', '–'], ['20', '20%']])
    expect(view.point(0).valueText).toBe('Rent: 60, 60%')
    expect(view.point(2).valueText).toBe('Refund: -10')
    expect(view.legend).toHaveLength(5)
  })

  it('finds slices clockwise from the top and ignores the corners, and keeps the readout over the hole', () => {
    const view = donutChartView({ label: 'Budget', items, size: 200 }, 'a')
    expect(view.indexAt(180, 100)).toBe(0)
    expect(view.indexAt(60, 30)).toBe(4)
    expect(view.indexAt(35, 150)).toBe(1)
    expect(view.indexAt(100, 100)).toBeNull()
    expect(view.indexAt(1, 1)).toBeUndefined()
  })

  it('closes the ring for one item and reports an empty total', () => {
    const one = donutChartView({ label: 'One', items: [{ label: 'All', value: 3 }] }, 'a')
    expect(marks(one, 'slice')[0]!.d.match(/A/g)).toHaveLength(4)
    expect(one.point(0).valueText).toBe('All: 3, 100%')
    const none = donutChartView({ label: 'None', items: [{ label: 'Loss', value: -3 }, { label: 'Zero', value: 0 }] }, 'a')
    expect(none.empty).toBe('No data to display')
    expect(none.count).toBe(0)
    expect(none.table!.rows).toHaveLength(2)
  })
})

describe('text alternatives', () => {
  it('names the drawing and lists every value in the table', () => {
    const view = lineChartView(sales, 'a')
    expect(view.imageLabel).toBe('Sales. Line chart with 2 series and 3 categories, values from -15 to 30')
    expect(view.table).toEqual({
      caption: 'Sales',
      columns: ['Category', 'Online', 'Store'],
      rows: [
        { key: '0', header: 'Q1', cells: ['10', '5'] },
        { key: '1', header: 'Q2', cells: ['20', '-15'] },
        { key: '2', header: 'Q3', cells: ['30', 'No data'] },
      ],
    })
    expect(view.point(1).valueText).toBe('Q2: Online 20, Store -15')
  })

  it('describes a chart without values', () => {
    for (const view of [
      lineChartView({ label: 'Empty', categories: [], series: [] }, 'a'),
      barChartView({ label: 'Empty', categories: ['a'], series: [{ name: 'x', values: [null] }] }, 'a'),
      donutChartView({ label: 'Empty', items: [] }, 'a'),
    ]) {
      expect(view.empty).toBe('No data to display')
      expect(view.count).toBe(0)
      expect(view.marks).toEqual([])
      expect(view.indexAt(100, 100)).toBeUndefined()
      expect(numbers(view)).not.toMatch(/NaN|Infinity/)
    }
  })

  it('localizes numbers, formats, and every built-in string', () => {
    const view = donutChartView({
      label: 'Бюджет', locale: 'uk', items: [{ label: 'Оренда', value: 1234.5 }],
      labels: { total: 'Разом', dataTable: 'Таблиця', share: undefined, summary: ({ points }) => `Елементів: ${points}` },
    }, 'a')
    expect(view.center!.value.replace(/\s/g, ' ')).toBe('1 234,5')
    expect(view.center!.label).toBe('Разом')
    expect(view.imageLabel).toBe('Бюджет. Елементів: 1')
    expect(view.table!.columns[2]).toBe('Share')
    const money = barChartView({ ...sales, formatValue: value => `$${value}` }, 'a')
    expect(money.point(0).valueText).toBe('Q1: Online $10, Store $5')
    expect(ticks(money)).toContain('$20')
  })
})
