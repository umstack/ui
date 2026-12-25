import { describe, expect, it } from 'vitest'
import { areaChartView, barChartView, comboChartView, lineChartView, sharedChartDomain, smallMultiplesView, stackSeries } from '../chart.js'
import type { ChartMark, ChartView } from '../chart.js'

const marks = (view: ChartView, kind: string) => view.marks.filter(mark => mark.kind === kind)
/** Vertical positions of a path that only uses absolute M, L, H, V, and Q commands. */
const heights = ({ d }: ChartMark) => [...d.matchAll(/([MLVQH])([^MLVQHZ]*)/g)].flatMap(([, command, raw]) => {
  const numbers = raw!.trim().split(/[ ,]+/).map(Number)
  return command === 'H' ? [] : command === 'V' ? numbers : numbers.filter((_, index) => index % 2 === 1)
})
const drawn = (view: ChartView) => [
  ...view.marks, ...view.grid, ...view.legend.flatMap(key => key.marks), ...view.point(0).marks,
].map(({ d }) => d).join(' ')
const inPlot = (view: ChartView, mark: ChartMark) => heights(mark).every(y => y >= 0 && y <= view.height - 28 + 0.01)

describe('stacks', () => {
  it('stays finite when the sum of a stack is larger than the largest number', () => {
    const huge = Number.MAX_VALUE
    const options = { label: 'Huge', categories: ['A'], series: [{ name: 'One', values: [huge] }, { name: 'Two', values: [huge] }] }
    for (const view of [
      barChartView({ ...options, layout: 'stacked' }, 'huge'),
      areaChartView({ ...options, stacked: true }, 'huge'),
      comboChartView({ ...options, barLayout: 'stacked' }, 'huge'),
    ]) {
      expect(drawn(view)).not.toMatch(/NaN|Infinity/)
      expect(JSON.stringify([view.axis, view.table, view.imageLabel, view.point(0)])).not.toMatch(/NaN|∞|Infinity|null/)
    }
  })

  it('keeps a zero of a negative series on the negative side, so its area never jumps over the others', () => {
    const { segments } = stackSeries([{ values: [100, 100, 100] }, { values: [-20, 0, -20] }], 3, 'stacked')
    expect(segments[1]!.map(segment => segment!.end)).toEqual([-20, 0, -20])
    expect(segments[0]!.map(segment => segment!.end)).toEqual([100, 100, 100])
  })

  it('draws every fill of overlapping areas below every line', () => {
    const view = areaChartView({
      label: 'Overlap', categories: ['A', 'B'], series: [{ name: 'One', values: [1, 2] }, { name: 'Two', values: [2, 3] }],
    }, 'overlap')
    expect(view.marks.map(({ kind }) => kind)).toEqual(['area', 'area', 'texture', 'line', 'marker', 'line', 'marker'])
  })
})

describe('combo chart', () => {
  const categories = ['Jan', 'Feb']

  it('describes its series without any value, in the legend and with marks for each key', () => {
    const view = comboChartView({
      label: 'Loading', categories,
      series: [{ name: 'Orders', type: 'bar', values: [] }, { name: 'Rate', type: 'line', axis: 'secondary', values: [] }],
      comparison: { series: [{ name: 'Orders', values: [] }] },
    }, 'combo-empty')
    expect(view.empty).toBe('No data to display')
    expect(view.legend.map(({ label, marks: symbol }) => [label, symbol?.[0]?.kind])).toEqual([
      ['Orders', 'bar'], ['Orders (Previous period)', 'comparison-bar'], ['Rate', 'line'],
    ])
  })

  it('draws the previous period of stacked bars as its own stack inside the plot', () => {
    const view = comboChartView({
      label: 'Stacked', categories, barLayout: 'stacked',
      series: [{ name: 'Online', values: [10, 20] }, { name: 'Store', values: [10, 20] }, { name: 'Plan', type: 'line', values: [25, 30] }],
      comparison: { label: 'Last year', series: [{ name: 'Online', values: [60, 70] }, { name: 'Store', values: [60, 70] }] },
    }, 'combo-stacked-comparison')
    const previous = marks(view, 'comparison-bar')
    expect(previous.map(({ key }) => key)).toEqual(['cmp-0', 'cmp-1'])
    expect(previous.every(mark => inPlot(view, mark))).toBe(true)
    // In January the second series starts where the first one ends.
    const january = previous.map(({ d, ...mark }) => heights({ ...mark, d: d.slice(0, d.indexOf('Z')) }))
    expect(Math.max(...january[1]!)).toBe(Math.min(...january[0]!))
    // 140 is the highest previous stack, so the axis reaches it.
    expect(Math.max(...view.axis.filter(({ key }) => key.startsWith('primary-')).map(({ text }) => Number(text)))).toBeGreaterThanOrEqual(140)
    const bars = (kind: string) => marks(view, kind)[0]!.d.match(/^M(\S+)/)![1]
    expect(bars('comparison-bar')).not.toBe(bars('bar'))
  })

  it('plots an annotation against the axis that exists', () => {
    const series = [{ name: 'Rate', type: 'line' as const, axis: 'secondary' as const, values: [2, 4] }]
    const onlySecondary = comboChartView({
      label: 'Rate', categories, series, formatSecondaryValue: value => `${value}%`, targets: [{ label: 'Goal', value: 300 }],
    }, 'combo-secondary')
    expect(inPlot(onlySecondary, marks(onlySecondary, 'target')[0]!)).toBe(true)
    expect(onlySecondary.legend.at(-1)).toMatchObject({ label: 'Goal', value: '300%' })
    expect(onlySecondary.axis.filter(({ role }) => role === 'title').map(({ text }) => text)).toEqual(['Rate'])

    const onlyPrimary = comboChartView({
      label: 'Orders', categories, series: [{ name: 'Orders', values: [2, 4] }],
      formatSecondaryValue: value => `${value}%`, targets: [{ label: 'Goal', value: 300, axis: 'secondary' }],
    }, 'combo-primary')
    expect(inPlot(onlyPrimary, marks(onlyPrimary, 'target')[0]!)).toBe(true)
    expect(onlyPrimary.legend.at(-1)).toMatchObject({ label: 'Goal', value: '300' })
  })

  it('draws every series, target, and range on the scale of its own axis', () => {
    const view = comboChartView({
      label: 'Orders and rate', categories,
      series: [{ name: 'Orders', values: [400, 200] }, { name: 'Rate', type: 'line', axis: 'secondary', values: [5, 2.5] }],
      targets: [{ label: 'Orders goal', value: 900 }, { label: 'Rate goal', value: 9, axis: 'secondary' }],
      ranges: [{ label: 'Rate range', from: 2.5, to: 5, axis: 'secondary' }],
    }, 'combo-scales')
    /** Where a tick is drawn; its text stands 4px below its line. */
    const tick = (axis: string, text: string) => view.axis.find(label => label.key.startsWith(`${axis}-`) && label.text === text)!.y - 4
    const line = heights(marks(view, 'line')[0]!)
    expect(line).toEqual([tick('secondary', '5'), tick('secondary', '2.5')])
    expect(heights(marks(view, 'range')[0]!)[0]).toBe(tick('secondary', '5'))
    const [orders, rate] = marks(view, 'target').map(mark => heights(mark)[0])
    expect(orders).toBeGreaterThanOrEqual(28)
    expect(orders).toBeLessThan(tick('primary', '750'))
    expect(rate).toBeLessThan(tick('secondary', '7.5'))
  })

  it('leaves out an annotation whose axis has no values to compare with', () => {
    const view = comboChartView({
      label: 'Orders and rate', categories,
      series: [{ name: 'Orders', values: [] }, { name: 'Rate', type: 'line', axis: 'secondary', values: [2, 4] }],
      targets: [{ label: 'Goal', value: 300 }],
    }, 'combo-half')
    expect(marks(view, 'target')).toEqual([])
    expect(view.legend.map(({ label }) => label)).not.toContain('Goal')
  })
})

describe('annotations of 100%-stacked bars', () => {
  it('keeps a range inside the plot and leaves out a target that is not a share', () => {
    const view = barChartView({
      label: 'Share', layout: 'percent', categories: ['A'], series: [{ name: 'One', values: [1] }, { name: 'Two', values: [3] }],
      targets: [{ label: 'Half', value: 0.5 }, { label: 'Fifty', value: 50 }],
      ranges: [{ label: 'Upper', from: 0.8, to: 1.4 }],
    }, 'share')
    expect(marks(view, 'target').map(({ key }) => key)).toEqual(['target-0'])
    expect(view.legend.map(({ label }) => label)).toEqual(['One', 'Two', 'Upper', 'Half'])
    expect(inPlot(view, marks(view, 'range')[0]!)).toBe(true)
  })
})

it('widens the value axis to a target and a range outside the data', () => {
  const view = lineChartView({
    label: 'Orders', categories: ['A'], series: [{ name: 'Orders', values: [10] }],
    targets: [{ label: 'Goal', value: 900 }], ranges: [{ label: 'Loss', from: -300, to: -200 }],
  }, 'outside')
  expect(inPlot(view, marks(view, 'target')[0]!)).toBe(true)
  expect(inPlot(view, marks(view, 'range')[0]!)).toBe(true)
})

describe('small multiples', () => {
  const series = (values: (number | null)[]) => [{ name: 'Sales', values }]

  it('gives a series the same color in every panel, wherever it stands', () => {
    const view = smallMultiplesView({
      label: 'Regions', categories: ['A'],
      panels: [
        { label: 'North', series: [{ name: 'Online', values: [1] }, { name: 'Store', values: [2] }] },
        { label: 'South', series: [{ name: 'Store', values: [3] }] },
        { label: 'West', series: [{ name: 'Fair', values: [4], color: 1 }, { name: 'Online', values: [5] }] },
      ],
    }, 'colors')
    const colors = view.panels.map((panel, index) => marks(panel.create(`p${index}`), 'line').map(({ color }) => color))
    expect(colors).toEqual([['2', '3'], ['3'], ['1', '2']])
  })

  it('names a shared target in the shared legend when the first panel has no values', () => {
    const view = smallMultiplesView({
      label: 'Regions', categories: ['A'], targets: [{ label: 'Goal', value: 5 }],
      panels: [{ label: 'North', series: series([null]) }, { label: 'South', series: series([3]) }],
    }, 'first-empty')
    expect(view.legend.map(({ label }) => label)).toEqual(['Sales', 'Goal'])
  })

  it('gives every panel its own key, also when keys repeat', () => {
    const view = smallMultiplesView({
      label: 'Regions', categories: ['A'],
      panels: [{ key: '1', label: 'North', series: series([1]) }, { label: 'South', series: series([2]) }, { key: '1', label: 'West', series: series([3]) }],
    }, 'keys')
    expect(view.panels[0]!.key).toBe('1')
    expect(new Set(view.panels.map(({ key }) => key)).size).toBe(3)
  })

  it('keeps the panels while they have no values, so that a reload does not drop the focus', () => {
    const empty = smallMultiplesView({ label: 'Regions', categories: ['A'], panels: [{ key: 'n', label: 'North', series: series([null]) }] }, 'reload')
    expect(empty.empty).toBeUndefined()
    expect(empty.panels[0]!.create('n').empty).toBe('No data to display')
    expect(smallMultiplesView({ label: 'Regions', categories: [], panels: [] }, 'none').empty).toBe('No data to display')
  })

  it('ignores a previous period that no series is paired with', () => {
    expect(sharedChartDomain([{
      series: series([10]), comparison: { series: [...series([12]), { name: 'Unpaired', values: [900] }] },
    }])).toEqual({ min: 0, max: 12 })
    const chart = lineChartView({
      label: 'One', categories: ['A'], series: series([10]), comparison: { series: [...series([12]), { name: 'Unpaired', values: [900, 1, 2] }] },
    }, 'unpaired')
    expect(chart.count).toBe(1)
  })
})
