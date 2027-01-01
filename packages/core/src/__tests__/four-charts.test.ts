import { describe, expect, it } from 'vitest'
import { candlestickChartView } from '../candlestick-chart.js'
import type { CandlestickItem } from '../candlestick-chart.js'
import type { ChartShapeView } from '../chart-shapes-base.js'
import { createI18nContext } from '../i18n/index.js'
import uk from '../locales/uk.js'
import { radarChartView } from '../radar-chart.js'
import { sankeyChartView } from '../sankey-chart.js'
import type { SankeyLink } from '../sankey-chart.js'
import { sunburstChartView } from '../sunburst-chart.js'
import type { SunburstItem } from '../sunburst-chart.js'

const numbers = (d: string) => (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)
const marks = (view: ChartShapeView, kind: string) => view.marks.filter(mark => mark.kind === kind)
const pathOf = (view: ChartShapeView, kind: string) => marks(view, kind).map(({ d }) => d).join('')
const cells = (view: ChartShapeView) => (view.table ? view.table.rows.map(({ header, cells: values }) => [header, ...values]) : [])
const titles = (view: ChartShapeView) => Array.from({ length: view.count }, (_, index) => view.point(index).title)
const step = (view: ChartShapeView, index: number, key: string) => (view.move ? view.move(index, key, false) : undefined) ?? index

/** Everything a reader can reach has text and finite geometry. */
function expectSound(view: ChartShapeView) {
  const broken = /NaN|Infinity|undefined/
  expect([...view.marks, ...view.grid].map(({ d }) => d).join(' ')).not.toMatch(broken)
  for (let index = 0; index < view.count; index++) {
    const point = view.point(index)
    expect(point.valueText).not.toBe('')
    expect(`${point.left}${point.top}${point.highlight}${point.marks.map(({ d }) => d).join('')}`).not.toMatch(broken)
  }
}

/** A texture without its pattern would paint the mark black. */
function expectTextures(view: ChartShapeView) {
  const painted = [...view.marks, ...view.legend.flatMap(({ marks: list }) => list)].flatMap(({ fill }) => (fill === undefined ? [] : [fill]))
  expect(new Set(painted).size).toBeGreaterThan(1)
  expect(painted.filter(fill => !view.patterns.some(({ id }) => fill === `url(#${id})`))).toEqual([])
}

/** Number of points that the arrow keys reach from the first one. */
function reachable(view: ChartShapeView) {
  const seen = new Set([0])
  for (const index of seen) for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) seen.add(step(view, index, key))
  return seen.size
}

describe('radar chart', () => {
  const skills = (values: (number | null)[][], categories = ['Speed', 'Price', 'Support', 'Design']) =>
    radarChartView({ label: 'Skills', categories, series: values.map((list, index) => ({ name: `S${index + 1}`, values: list })) }, 'r')

  it('puts the first category at the top and continues clockwise on one scale', () => {
    const view = skills([[100, 50, 100, 0]])
    const [topX = 0, topY = 0, rightX = 0, rightY, bottomX, bottomY = 0, leftX, leftY] = numbers(pathOf(view, 'line'))
    expect([topX, bottomX, leftX]).toEqual([320, 320, 320])
    expect([rightY, leftY]).toEqual([160, 160])
    expect(160 - topY).toBe(bottomY - 160)
    expect((rightX - 320) * 2).toBeCloseTo(160 - topY, 1)
    expect(marks(view, 'area')).toHaveLength(1)
    expect(view.imageLabel).toBe('Skills. Radar chart with 1 series and 4 categories, values from 0 to 100')
  })

  it('reads every series at the spoke under the pointer and keeps the spoke in the center', () => {
    const view = skills([[1, 2, 3, 4], [4, 3, 2, 1]])
    expect([view.indexAt(320, 60), view.indexAt(400, 160), view.indexAt(320, 161), view.indexAt(5, 5)]).toEqual([0, 1, null, undefined])
    expect(view.point(1).valueText).toBe('Price: S1 2, S2 3')
  })

  it('opens the outline and fills nothing where a value is missing', () => {
    const view = skills([[1, null, 3, 4]])
    expect(marks(view, 'area')).toEqual([])
    expect(pathOf(view, 'line').match(/M/g)).toHaveLength(2)
    expect(view.point(1).valueText).toBe('Price: S1 No data')
  })

  it('moves the center below zero for negative values and marks the zero ring', () => {
    const view = skills([[-20, 40, 10, 0]])
    expect(view.grid.filter(({ baseline }) => baseline)).toHaveLength(1)
    expectSound(view)
  })

  it.each([1, 2])('draws %i categories without an area', count => {
    const view = skills([[3, 5].slice(0, count)], ['A', 'B'].slice(0, count))
    expect(marks(view, 'area')).toEqual([])
    expect(marks(view, 'line')).toHaveLength(count - 1)
    expect(marks(view, 'marker')).toHaveLength(1)
    expect(view.count).toBe(count)
    expectSound(view)
  })

  it('answers zero, extreme, and no values', () => {
    expectSound(skills([[0, 0, 0, 0]]))
    expectSound(skills([[Number.MAX_VALUE, -Number.MAX_VALUE, 1, 2]]))
    for (const view of [skills([]), skills([[null, null]]), skills([], [])]) {
      expect([view.empty, view.count, view.marks]).toEqual(['No data to display', 0, []])
    }
  })

  it('keeps names inside the drawing and leaves out those that would overlap', () => {
    const many = Array.from({ length: 300 }, (_, index) => `A very long name of a category number ${index}`)
    const view = radarChartView({ label: 'Many', categories: many, series: [{ name: 'S', values: many.map((_, index) => index) }] }, 'r', 320)
    const names = view.axis.filter(({ key }) => key.startsWith('category'))
    expect(names.length).toBeGreaterThan(4)
    expect(names.length).toBeLessThan(40)
    for (const { x, text, anchor } of names) {
      const size = text.length * 6.6
      expect(anchor === 'end' ? x - size : x).toBeGreaterThanOrEqual(0)
      if (anchor === 'start') expect(x + size).toBeLessThanOrEqual(320)
    }
    expect(view.point(299).title).toBe(many[299])
  })
})

describe('candlestick chart', () => {
  const week: CandlestickItem[] = [
    { label: 'Mon', open: 10, high: 16, low: 8, close: 14 },
    { label: 'Tue', open: 14, high: 15, low: 9, close: 10 },
    { label: 'Wed', open: 10, high: 12, low: 9, close: 10 },
    { label: 'Thu', open: 10, high: null, low: 9, close: 10 },
  ]
  const prices = (items = week, options = {}) => candlestickChartView({ label: 'Price', items, ...options }, 'c')

  it('separates rising, falling, and unchanged periods by shape as well as color', () => {
    const view = prices()
    expect(view.marks.map(({ kind }) => kind)).toEqual(['wick', 'wick', 'wick', 'rise', 'fall'])
    expect(view.legend.map(({ label }) => label)).toEqual(['Rising', 'Falling', 'Unchanged'])
    expect(view.imageLabel).toBe('Price. Candlestick chart with 4 periods, values from 8 to 16, 1 period without data')
  })

  it('reads all four values and the change', () => {
    const view = prices()
    expect(view.point(0).valueText).toBe('Mon: Rising, Open 10, High 16, Low 8, Close 14, Change +4 (+40%)')
    expect(view.point(3).valueText).toBe('Thu: No data')
    expect(cells(view)[3]).toEqual(['Thu', 'No data', 'No data', 'No data', 'No data', 'No data'])
    expect(view.csv && view.csv.rows[1]).toEqual(['Tue', 14, 15, 9, 10])
  })

  it('widens the axis and keeps the texts when high and low contradict the other values', () => {
    const view = prices([{ label: 'A', open: 10, high: 11, low: 9, close: 20 }])
    expect(view.imageLabel).toContain('from 9 to 20')
    expect(cells(view)[0]).toEqual(['A', '10', '11', '9', '20', '+10 (+100%)'])
    expectSound(view)
  })

  it('zooms along the periods and keeps the value axis', () => {
    const items = Array.from({ length: 100 }, (_, index) => ({ label: `D${index}`, open: index, high: index + 3, low: index - 3, close: index + 1 }))
    const part = candlestickChartView({ label: 'Price', items, zoomable: true }, 'c', undefined, { x: 0.5, y: 0, scaleX: 4, scaleY: 1 })
    const values = (view: ChartShapeView) => view.axis.filter(({ key }) => key.startsWith('y')).map(({ text }) => text)
    expect(values(part)).toEqual(values(prices(items)))
    expect([49, 50, 74, 75].map(index => part.isShown && part.isShown(index))).toEqual([false, true, true, false])
    expect(cells(part)).toHaveLength(100)
  })

  it('answers one, zero, negative, extreme, very many, and no values', () => {
    const same = (value: number) => ({ label: 'One', open: value, high: value, low: value, close: value })
    const huge = Number.MAX_VALUE
    for (const item of [same(5), same(0), { label: 'Oil', open: 10, high: 12, low: -40, close: -37 }, { label: 'Huge', open: -huge, high: huge, low: -huge, close: huge }]) {
      expectSound(prices([item]))
    }
    const many = prices(Array.from({ length: 5000 }, (_, index) => ({ label: `D${index}`, open: 1, high: 3, low: 0, close: index % 2 ? 2 : 0.5 })))
    expect(many.marks.length).toBeLessThanOrEqual(5)
    expect(prices([]).empty).toBe('No data to display')
    expect(prices([{ label: 'A', open: NaN, high: 1, low: 1, close: 1 }]).count).toBe(0)
  })
})

describe('sunburst chart', () => {
  const budget: SunburstItem[] = [
    { label: 'Teaching', children: [
      { label: 'Salaries', value: 999, children: [{ label: 'Professors', value: 45 }, { label: 'Assistants', value: 15 }] },
      { label: 'Books', value: 15 },
    ] },
    { label: 'Campus', value: 25 },
  ]
  const burst = (items: readonly SunburstItem[] = budget, options = {}) => sunburstChartView({ label: 'Budget', items, ...options }, 's')

  it('draws one ring per level and sums the parts of an item', () => {
    const view = burst()
    expect(marks(view, 'slice')).toHaveLength(6)
    expect(cells(view)).toEqual([
      ['Teaching', '75', '75%', '–'],
      ['Teaching / Salaries', '60', '60%', '80%'],
      ['Teaching / Salaries / Professors', '45', '45%', '75%'],
      ['Teaching / Salaries / Assistants', '15', '15%', '25%'],
      ['Teaching / Books', '15', '15%', '20%'],
      ['Campus', '25', '25%', '–'],
    ])
    expect(view.center).toEqual({ label: 'Total', value: '100' })
    expect(view.imageLabel).toBe('Budget. Sunburst chart with 6 items and 3 levels, total 100')
    expect(view.point(1).valueText).toBe('Teaching / Salaries: 60, 60%, 80% of Teaching')
  })

  it('walks along a ring and between the levels', () => {
    const view = burst()
    const walk = (...keys: string[]) => view.point(keys.reduce((index, key) => step(view, index, key), 0)).title
    expect(walk('ArrowDown', 'ArrowDown')).toBe('Professors')
    expect(walk('ArrowDown', 'ArrowDown', 'ArrowRight')).toBe('Assistants')
    expect(walk('ArrowDown', 'ArrowRight', 'ArrowUp')).toBe('Teaching')
    expect(walk('ArrowRight', 'ArrowDown', 'ArrowRight')).toBe('Campus')
    expect(reachable(view)).toBe(view.count)
  })

  it('has a pattern for every texture', () => {
    expectTextures(sunburstChartView({ label: 'Parts', items: ['A', 'B', 'C', 'D'].map(label => ({ label, value: 5 })) }, 's'))
  })

  it('finds the part under the pointer and nothing where an item has no parts', () => {
    const view = burst()
    expect([view.indexAt(160, 160), view.indexAt(260, 160)]).toEqual([null, 1])
    // The outer rings are empty beside “Campus”.
    expect([view.indexAt(70, 70), view.indexAt(0, 0)]).toEqual([undefined, undefined])
  })

  it('counts items below the last ring in their parent and keeps them in the table', () => {
    const view = burst(budget, { maxDepth: 1 })
    expect(titles(view)).toEqual(['Teaching', 'Campus'])
    expect(cells(view)).toHaveLength(6)
    expect(view.point(0).valueText).toBe('Teaching: 75, 75%')
  })

  it('gives zero, negative, and missing values no part of the ring', () => {
    const view = burst([{ label: 'A', value: 10 }, { label: 'B', value: -5 }, { label: 'C', value: 0 }, { label: 'D' }])
    expect(view.count).toBe(1)
    expect(cells(view)).toEqual([['A', '10', '100%'], ['B', '-5', '–'], ['C', '0', '0%'], ['D', 'No data', '–']])
    expect(view.center && view.center.value).toBe('10')
    expectSound(view)
  })

  it('ends when an item contains itself, and survives a very deep tree', () => {
    const children: SunburstItem[] = [{ label: 'Inside', value: 2 }]
    const loop: SunburstItem = { label: 'Loop', children }
    children.push({ label: 'Back', children: [loop] })
    const view = burst([loop])
    expect(cells(view).map(([name]) => name)).toEqual(['Loop', 'Loop / Inside', 'Loop / Back'])
    expectSound(view)

    let deep: SunburstItem = { label: 'x', value: 1 }
    for (let level = 0; level < 2000; level++) deep = { label: 'x', children: [deep] }
    expect(burst([deep]).count).toBe(5)
  })

  it('answers extreme, very many, and no items', () => {
    expect(burst([]).empty).toBe('No data to display')
    expect(burst([{ label: 'A', value: 0 }]).empty).toBe('No data to display')
    expectSound(burst([{ label: 'A', value: Number.MAX_VALUE }, { label: 'B', value: Number.MAX_VALUE }]))
    const many = burst(Array.from({ length: 20_000 }, (_, index) => ({ label: `A very long name of an item ${index}`, value: index === 0 ? 1e6 : 1 })))
    expect(many.count).toBe(20_000)
    expect(many.marks.length).toBeLessThan(3000)
  })
})

describe('sankey chart', () => {
  const admission: SankeyLink[] = [
    { source: 'School', target: 'Applied', value: 300 },
    { source: 'College', target: 'Applied', value: 100 },
    { source: 'Applied', target: 'Enrolled', value: 250 },
    { source: 'Applied', target: 'Rejected', value: 150 },
  ]
  const flow = (links: readonly SankeyLink[] = admission, options = {}) => sankeyChartView({ label: 'Admission', links, ...options }, 'k')
  const thickness = (d: string) => {
    const [, , , , , , , end = 0, edge = 0] = numbers(d)
    return edge - end
  }

  it('draws every flow as wide as its value and reads nodes and flows', () => {
    const view = flow()
    expect(marks(view, 'node')).toHaveLength(5)
    const widths = marks(view, 'flow').map(({ d }) => thickness(d)).sort((a, b) => a - b)
    expect(widths.map(width => Math.round((width / (widths[0] ?? 1)) * 10) / 10)).toEqual([1, 1.5, 2.5, 3])
    expect(view.imageLabel).toBe('Admission. Sankey chart with 5 nodes and 4 flows')
    expect(view.point(titles(view).indexOf('Applied')).valueText).toBe('Applied: Incoming 400, Outgoing 400')
    expect(view.point(titles(view).indexOf('From Applied to Enrolled')).valueText).toBe('From Applied to Enrolled: 250, 62.5% of Applied')
    expectSound(view)
  })

  it('follows the flows with the arrow keys and reaches everything', () => {
    const view = flow([...admission, { source: 'Other', target: 'Apart', value: 5 }])
    const school = titles(view).indexOf('School')
    const out = step(view, school, 'ArrowRight')
    expect(titles(view)[out]).toBe('From School to Applied')
    expect(titles(view)[step(view, out, 'ArrowRight')]).toBe('Applied')
    expect(step(view, out, 'ArrowLeft')).toBe(school)
    expect(reachable(view)).toBe(view.count)
  })

  it('has a pattern for every texture', () => {
    expectTextures(sankeyChartView({ label: 'Flows', links: ['A', 'B', 'C', 'D'].map(source => ({ source, target: 'E', value: 5 })) }, 'k'))
  })

  it('finds every node and flow under the pointer', () => {
    const view = flow()
    marks(view, 'node').forEach(({ d }, index) => {
      const [x = 0, y = 0] = numbers(d)
      expect(view.indexAt(x + 2, y + 2)).toBe(index)
    })
    marks(view, 'flow').forEach(({ d }, index) => {
      const [x = 0, top = 0, , , , , end = 0, endTop = 0] = numbers(d)
      expect(view.indexAt((x + end) / 2, (top + endTop + thickness(d)) / 2)).toBe(5 + index)
    })
  })

  it('keeps the nodes of a column apart and inside the drawing', () => {
    const links = Array.from({ length: 60 }, (_, index) => ({ source: `s${index % 20}`, target: `t${(index * 7) % 40}`, value: 1 + (index % 9) }))
    const columns = new Map<number, [number, number][]>()
    for (const { d } of marks(flow(links, { height: 300 }), 'node')) {
      const [x = 0, top = 0] = numbers(d)
      const column = columns.get(Math.round(x / 100)) ?? []
      column.push([top, Math.max(...(d.match(/[V ][-\d.]+(?=[A-Z])/g) ?? []).map(part => Number(part.slice(1))))])
      columns.set(Math.round(x / 100), column)
    }
    expect(columns.size).toBe(2)
    for (const spans of columns.values()) {
      spans.sort(([a], [b]) => a - b)
      spans.forEach(([top, bottom], index) => {
        expect(top).toBeGreaterThanOrEqual(7.9)
        expect(bottom).toBeLessThanOrEqual(292.1)
        const next = spans[index + 1]
        if (next) expect(next[0]).toBeGreaterThanOrEqual(bottom)
      })
    }
  })

  it('draws a cycle without the flow that closes it, and says so', () => {
    const view = flow([
      { source: 'A', target: 'B', value: 10 }, { source: 'B', target: 'C', value: 8 },
      { source: 'C', target: 'A', value: 3 }, { source: 'B', target: 'B', value: 2 },
    ])
    expect(marks(view, 'flow')).toHaveLength(2)
    expect(view.legend.map(({ label }) => label)).toEqual(['2 flows lead back and are not drawn'])
    expect(view.imageLabel).toContain('3 nodes and 2 flows, 2 flows lead back and are not drawn')
    expect(cells(view)).toEqual([
      ['A', 'B', '10', ''], ['B', 'C', '8', ''], ['C', 'A', '3', 'Leads back, not drawn'], ['B', 'B', '2', 'Leads back, not drawn'],
    ])
    expectSound(view)
  })

  it('starts a cycle where the data starts', () => {
    const view = flow([
      { source: 'Review', target: 'Draft', value: 2 }, { source: 'Idea', target: 'Draft', value: 9 }, { source: 'Draft', target: 'Review', value: 11 },
    ])
    expect(cells(view).map(row => row[3])).toEqual(['Leads back, not drawn', '', ''])
  })

  it('ends on a node that only flows into itself, a large tangle, and a long chain', () => {
    expect(flow([{ source: 'A', target: 'A', value: 1 }]).empty).toBe('No data to display')
    const tangle = flow(Array.from({ length: 4000 }, (_, index) => ({ source: `n${index % 200}`, target: `n${(index * 31 + 7) % 200}`, value: (index % 5) + 1 })))
    expect(tangle.marks.map(({ d }) => d).join()).not.toMatch(/NaN|Infinity/)
    expect(flow(Array.from({ length: 3000 }, (_, index) => ({ source: `n${index}`, target: `n${index + 1}`, value: 1 }))).count).toBe(6001)
  })

  it('lists zero, negative, and missing values without drawing them', () => {
    const view = flow([...admission, { source: 'X', target: 'Applied', value: 0 }, { source: 'X', target: 'Y', value: -4 }, { source: 'Y', target: 'Z', value: null }])
    expect(view.count).toBe(9)
    expect(cells(view).slice(4)).toEqual([['X', 'Applied', '0'], ['X', 'Y', '-4'], ['Y', 'Z', 'No data']])
    expect([flow([]).empty, flow([]).table]).toEqual(['No data to display', undefined])
    expectSound(flow([{ source: 'A', target: 'B', value: Number.MAX_VALUE }, { source: 'A', target: 'C', value: Number.MAX_VALUE }]))
  })

  it('shortens long labels only in the drawing', () => {
    const long = 'A very long name of a node that does not fit anywhere in the drawing, whatever its width'
    const view = flow([{ source: 'a', target: 'b', value: 1 }], { nodes: [{ id: 'a', label: long }, { id: 'b', label: 'B' }, { id: 'unused' }] })
    expect(view.shapeLabels.map(({ text }) => text.endsWith('…'))).toEqual([true, false])
    expect(titles(view)).toEqual([long, 'B', `From ${long} to B`])
  })

  it('zooms the drawing and keeps the place of every point', () => {
    const zoomed = sankeyChartView({ label: 'A', links: admission, zoomable: true }, 'k', undefined, { x: 0, y: 0, scaleX: 3, scaleY: 3 })
    const whole = flow()
    const places = (view: ChartShapeView) => titles(view).map((_, index) => view.position && view.position(index))
    places(whole).forEach((place, index) => {
      const same = places(zoomed)[index]
      expect(same && same.x).toBeCloseTo(place ? place.x : -1, 1)
      expect(same && same.y).toBeCloseTo(place ? place.y : -1, 1)
    })
    expect(new Set(titles(zoomed).map((_, index) => zoomed.isShown && zoomed.isShown(index)))).toEqual(new Set([true, false]))
  })
})

describe('language of the four charts', () => {
  const shared = { label: 'Тест', locale: 'uk', i18n: createI18nContext({ locale: 'uk', locales: uk }) }
  const day = { label: 'Пн', open: 1, high: 2, low: 1, close: 2 }

  it('says the summaries and readouts in the language of the page', () => {
    const radar = radarChartView({ ...shared, categories: ['А', 'Б', 'В'], series: [{ name: 'Р', values: [1, 2, 3.5] }] }, 'a')
    const sunburst = sunburstChartView({ ...shared, items: [{ label: 'А', children: [{ label: 'Б', value: 2 }, { label: 'В', value: 2 }] }] }, 'c')
    const sankey = sankeyChartView({ ...shared, links: [{ source: 'А', target: 'Б', value: 2 }, { source: 'Б', target: 'А', value: 1 }] }, 'd')
    expect(radar.imageLabel).toBe('Тест. Пелюсткова діаграма: 1 серія і 3 категорії, значення від 1 до 3,5')
    expect(candlestickChartView({ ...shared, items: [day] }, 'b').point(0).valueText)
      .toMatch(/^Пн: Зростання, Відкриття 1, Максимум 2, Мінімум 1, Закриття 2, Зміна \+1/)
    expect(sunburst.imageLabel).toContain('3 елементи і 2 рівні, разом 4')
    expect(sunburst.point(1).valueText).toMatch(/50.?% від «А»$/)
    expect(sankey.imageLabel).toContain('2 вузли і 1 потік, 1 потік веде назад і не показаний')
  })

  it('puts the labels of the app on top of the language', () => {
    const view = candlestickChartView({ ...shared, items: [day], labels: { rising: 'Ріст', open: undefined } }, 'b')
    expect(view.point(0).valueText).toMatch(/^Пн: Ріст, Відкриття 1/)
  })
})
