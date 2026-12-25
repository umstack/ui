import { describe, expect, it } from 'vitest'
import {
  areaChartView,
  barChartView,
  chartTicks,
  comboChartView,
  compareValue,
  createValueScale,
  lineChartView,
  numberFormats,
  sharedChartDomain,
  smallMultiplesView,
  stackSeries,
} from '../chart.js'
import type { ChartView } from '../chart.js'

const marks = (view: ChartView, kind: string) => view.marks.filter(mark => mark.kind === kind)
const allPaths = (view: ChartView) => [...view.marks, ...view.grid, ...view.legend.flatMap(key => key.marks)].map(({ d }) => d).join(' ')
const leftTicks = (view: ChartView) => view.axis.filter(({ anchor, role }) => anchor === 'end' && !role).map(({ text }) => text)
const rightTicks = (view: ChartView) => view.axis.filter(({ anchor, role }) => anchor === 'start' && !role).map(({ text }) => text)
const axisTitles = (view: ChartView) => view.axis.filter(({ role }) => role === 'title')

/** Deterministic Mulberry32 PRNG for reproducible property-style tests. */
function mulberry32(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('seeded property tests for chart arithmetic', () => {
  it('chartTicks always produces finite, strictly increasing bounds covering [min, max]', () => {
    const rand = mulberry32(0x20261225)
    for (let trial = 0; trial < 400; trial++) {
      const expA = Math.floor(rand() * 20) - 8 // 1e-8 .. 1e11
      const expB = Math.floor(rand() * 20) - 8
      const a = (rand() * 2 - 1) * 10 ** expA
      const b = trial % 10 === 0 ? a : (rand() * 2 - 1) * 10 ** expB
      const target = 2 + Math.floor(rand() * 8)
      const lo = Math.min(a, b)
      const hi = Math.max(a, b)
      const result = chartTicks(a, b, target)

      expect(result.values.length, `trial ${trial}`).toBeGreaterThanOrEqual(2)
      expect(result.values.length, `trial ${trial}`).toBeLessThanOrEqual(51)
      expect(result.values[0]!, `trial ${trial}`).toBeLessThanOrEqual(lo)
      expect(result.values.at(-1)!, `trial ${trial}`).toBeGreaterThanOrEqual(hi)
      for (let i = 0; i < result.values.length; i++) {
        const v = result.values[i]!
        expect(Number.isFinite(v), `trial ${trial} tick ${i}`).toBe(true)
        expect(Object.is(v, -0), `trial ${trial} no -0`).toBe(false)
        if (i > 0) expect(v, `trial ${trial} strict order`).toBeGreaterThan(result.values[i - 1]!)
      }
      if (result.step > 0) {
        for (let i = 1; i < result.values.length; i++) {
          const gap = result.values[i]! - result.values[i - 1]!
          expect(Math.abs(gap - result.step), `trial ${trial} uniform step`).toBeLessThanOrEqual(result.step * 1e-6 + 1e-12)
        }
      }
    }
  })

  it('createValueScale maps monotonically onto [top, bottom] and honors explicit bounds', () => {
    const rand = mulberry32(0x568569)
    const formats = numberFormats({})
    for (let trial = 0; trial < 250; trial++) {
      const top = 12 + Math.floor(rand() * 20)
      const bottom = top + 80 + Math.floor(rand() * 300)
      const v1 = (rand() * 2 - 1) * 10 ** (Math.floor(rand() * 10) - 3)
      const v2 = (rand() * 2 - 1) * 10 ** (Math.floor(rand() * 10) - 3)
      const min = Math.min(v1, v2)
      const max = Math.max(v1, v2)
      const explicitMin = trial % 3 === 0 ? min - rand() * Math.abs(max - min + 1) : undefined
      const explicitMax = trial % 3 === 0 ? max + rand() * Math.abs(max - min + 1) : undefined
      const zeroBaseline = trial % 2 === 0

      const scale = createValueScale({
        min, max, hasValues: true, top, bottom, maxLabelWidth: 120,
        zeroBaseline, formats, explicitMin, explicitMax,
      })

      expect(scale.y(scale.low)).toBeCloseTo(bottom, 6)
      expect(scale.y(scale.high)).toBeCloseTo(top, 6)
      expect(scale.baseline).toBeGreaterThanOrEqual(top - 1e-6)
      expect(scale.baseline).toBeLessThanOrEqual(bottom + 1e-6)
      if (explicitMin !== undefined) expect(scale.low).toBeLessThanOrEqual(explicitMin)
      if (explicitMax !== undefined) expect(scale.high).toBeGreaterThanOrEqual(explicitMax)
      if (zeroBaseline) {
        expect(scale.low).toBeLessThanOrEqual(0)
        expect(scale.high).toBeGreaterThanOrEqual(0)
      }
      const mid = (scale.low + scale.high) / 2
      expect(scale.y(min)).toBeGreaterThanOrEqual(scale.y(max) - 1e-9)
      expect(scale.y(mid)).toBeCloseTo((top + bottom) / 2, 5)
    }
  })

  it('stackSeries preserves diverging sums in stacked mode and unit shares in percent mode', () => {
    const rand = mulberry32(0x100568)
    for (let trial = 0; trial < 250; trial++) {
      const seriesCount = 1 + Math.floor(rand() * 6)
      const categories = 1 + Math.floor(rand() * 8)
      const rows = Array.from({ length: seriesCount }, () => ({
        values: Array.from({ length: categories }, () => {
          const r = rand()
          if (r < 0.15) return undefined
          if (r < 0.25) return 0
          return Math.round((rand() * 200 - 80) * 100) / 100
        }),
      }))

      const stacked = stackSeries(rows, categories, 'stacked')
      for (let c = 0; c < categories; c++) {
        let posSum = 0
        let negSum = 0
        let posCursor = 0
        let negCursor = 0
        let posOuter = 0
        let negOuter = 0
        let anyFinite = false
        for (let s = 0; s < seriesCount; s++) {
          const v = rows[s]!.values[c]
          const seg = stacked.segments[s]![c]
          if (v === undefined) {
            expect(seg).toBeUndefined()
            continue
          }
          anyFinite = true
          expect(seg).toBeDefined()
          expect(seg!.value).toBe(v)
          if (v > 0) {
            expect(seg!.visible).toBe(true)
            expect(seg!.start).toBeCloseTo(posCursor, 9)
            expect(seg!.end).toBeCloseTo(posCursor + v, 9)
            posCursor = seg!.end
            posSum += v
            if (seg!.outer) posOuter++
          } else if (v < 0) {
            expect(seg!.visible).toBe(true)
            expect(seg!.start).toBeCloseTo(negCursor, 9)
            expect(seg!.end).toBeCloseTo(negCursor + v, 9)
            negCursor = seg!.end
            negSum += v
            if (seg!.outer) negOuter++
          } else {
            expect(seg!.visible).toBe(false)
            expect(seg!.start).toBeCloseTo(seg!.end, 9)
          }
        }
        expect(posOuter).toBe(posSum > 0 ? 1 : 0)
        expect(negOuter).toBe(negSum < 0 ? 1 : 0)
        if (anyFinite) {
          expect(stacked.totals[c]).toBeCloseTo(posSum + negSum, 9)
          expect(posSum).toBeLessThanOrEqual(stacked.max + 1e-9)
          expect(negSum).toBeGreaterThanOrEqual(stacked.min - 1e-9)
        } else {
          expect(stacked.totals[c]).toBeUndefined()
        }
      }

      const pct = stackSeries(rows, categories, 'percent')
      for (let c = 0; c < categories; c++) {
        const positives = rows.map(row => row.values[c]).filter((v): v is number => v !== undefined && v > 0)
        if (positives.length === 0) {
          expect(pct.totals[c]).toBeUndefined()
          for (let s = 0; s < seriesCount; s++) expect(pct.segments[s]![c]).toBeUndefined()
          continue
        }
        let shareSum = 0
        let cursor = 0
        let outerCount = 0
        for (let s = 0; s < seriesCount; s++) {
          const v = rows[s]!.values[c]
          const seg = pct.segments[s]![c]
          if (v === undefined || v < 0) {
            expect(seg).toBeUndefined()
            continue
          }
          expect(seg).toBeDefined()
          if (v === 0) {
            expect(seg!.visible).toBe(false)
            expect(seg!.share).toBe(0)
            continue
          }
          expect(seg!.visible).toBe(true)
          expect(seg!.start).toBeCloseTo(cursor, 9)
          expect(seg!.end).toBeGreaterThanOrEqual(seg!.start)
          expect(seg!.end).toBeLessThanOrEqual(1)
          cursor = seg!.end
          shareSum += seg!.share!
          if (seg!.outer) outerCount++
        }
        expect(shareSum).toBeCloseTo(1, 9)
        expect(cursor).toBe(1)
        expect(outerCount).toBe(1)
      }
    }
  })

  it('compareValue computes exact signed diffs and safe percentage change', () => {
    const rand = mulberry32(0x581)
    const formats = numberFormats({})
    for (let trial = 0; trial < 200; trial++) {
      const current = Math.round((rand() * 400 - 200) * 100) / 100
      const previous = trial % 15 === 0 ? 0 : Math.round((rand() * 400 - 200) * 100) / 100
      const delta = compareValue(current, previous, formats)!
      expect(delta.diff).toBeCloseTo(current - previous, 9)
      if (previous === 0) {
        expect(delta.percent).toBeUndefined()
        expect(delta.text).not.toContain('%')
      } else {
        expect(delta.percent).toBeCloseTo((current - previous) / Math.abs(previous), 9)
        expect(delta.text).toContain('%')
      }
      if (delta.diff > 0) expect(delta.text.startsWith('+')).toBe(true)
      else if (delta.diff < 0) expect(delta.text).toMatch(/^[-−]/)
      else expect(delta.text.startsWith('0')).toBe(true)
    }
  })

  it('sharedChartDomain unifies y-axis ticks across generated small-multiple panels', () => {
    const rand = mulberry32(0x577)
    for (let trial = 0; trial < 80; trial++) {
      const panelCount = 2 + Math.floor(rand() * 4)
      const categories = ['A', 'B', 'C', 'D']
      const type = (['line', 'bar', 'area'] as const)[trial % 3]!
      const panels = Array.from({ length: panelCount }, (_, p) => ({
        key: `p-${p}`,
        label: `Region ${p + 1}`,
        series: [{
          name: 'Sales',
          values: categories.map(() => (rand() < 0.15 ? null : Math.round((rand() * 500 - 50) * 10) / 10)),
        }],
      }))
      const view = smallMultiplesView({ label: 'Regions', type, categories, panels }, `sm-${trial}`)
      const rendered = view.panels.map((panel, index) => panel.create(`p-${index}`, 320))
      const withData = rendered.filter(panel => !panel.empty)
      if (withData.length > 1) {
        const expectedTicks = leftTicks(withData[0]!)
        for (const panel of withData.slice(1)) {
          expect(leftTicks(panel)).toEqual(expectedTicks)
        }
      }
    }
  })
})

describe('568: stacked and 100%-stacked bars', () => {
  const data = {
    label: 'Revenue by channel',
    categories: ['Q1', 'Q2', 'Q3', 'Q4'],
    series: [
      { name: 'Online', values: [40, 60, null, -20] },
      { name: 'Store', values: [20, -10, 50, 0] },
      { name: 'Wholesale', values: [40, 40, 50, -30] },
    ],
  }

  it('stacks positive values above zero and negative values below zero, omitting missing values', () => {
    const view = barChartView({ ...data, layout: 'stacked' }, 'st')
    expect(allPaths(view)).not.toMatch(/NaN|Infinity/)
    // Q1 positive sum = 100, Q4 negative sum = -50
    const tickNums = leftTicks(view).map(Number)
    expect(Math.min(...tickNums)).toBeLessThanOrEqual(-50)
    expect(Math.max(...tickNums)).toBeGreaterThanOrEqual(100)
    // Total column in data table and Total in readout
    expect(view.table!.columns).toEqual(['Category', 'Online', 'Store', 'Wholesale', 'Total'])
    expect(view.table!.rows[0]!.cells).toEqual(['40', '20', '40', '100'])
    expect(view.table!.rows[1]!.cells).toEqual(['60', '-10', '40', '90'])
    expect(view.table!.rows[2]!.cells).toEqual(['No data', '50', '50', '100'])
    expect(view.table!.rows[3]!.cells).toEqual(['-20', '0', '-30', '-50'])
    expect(view.point(1).valueText).toBe('Q2: Online 60, Store -10, Wholesale 40, Total 90')
    // Textures separate series beyond the first
    expect(marks(view, 'texture').length).toBeGreaterThanOrEqual(2)
  })

  it('stacks positive shares to 100% and excludes negative and missing values from bars', () => {
    const view = barChartView({ ...data, layout: 'percent' }, 'pct')
    expect(leftTicks(view)[0]).toBe('0%')
    expect(leftTicks(view).at(-1)).toBe('100%')
    // Q1: 40 (40%), 20 (20%), 40 (40%)
    expect(view.table!.rows[0]!.cells).toEqual(['40 (40%)', '20 (20%)', '40 (40%)'])
    // Q2: Online 60 (60%), Store -10 (no share), Wholesale 40 (40%)
    expect(view.table!.rows[1]!.cells).toEqual(['60 (60%)', '-10', '40 (40%)'])
    // Q3: Online missing, Store 50 (50%), Wholesale 50 (50%)
    expect(view.table!.rows[2]!.cells).toEqual(['No data', '50 (50%)', '50 (50%)'])
    // Q4: no positive values at all -> no shares
    expect(view.table!.rows[3]!.cells).toEqual(['-20', '0', '-30'])
    expect(view.point(1).valueText).toBe('Q2: Online 60 (60%), Store -10, Wholesale 40 (40%)')
  })

  it('reports empty state in percent mode when there are no positive values', () => {
    const view = barChartView({
      label: 'Losses',
      layout: 'percent',
      categories: ['Q1', 'Q2'],
      series: [{ name: 'A', values: [-10, 0] }, { name: 'B', values: [null, -5] }],
    }, 'pct-empty')
    expect(view.empty).toBe('No data to display')
    expect(view.count).toBe(0)
    expect(view.marks).toEqual([])
    expect(view.table!.rows).toHaveLength(2)
  })
})

describe('569: single and stacked area chart', () => {
  const traffic = {
    label: 'Site traffic',
    categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    series: [
      { name: 'Organic', values: [120, 150, null, 180, 210] },
      { name: 'Paid', values: [40, 50, 60, 0, 70] },
    ],
  }

  it('draws area fills, lines, markers, and textures, breaking cleanly at gaps', () => {
    const view = areaChartView(traffic, 'area-single')
    expect(view.type).toBe('area')
    expect(view.imageLabel).toContain('Area chart')
    expect(marks(view, 'area')).toHaveLength(2)
    expect(marks(view, 'line')).toHaveLength(2)
    expect(marks(view, 'texture')).toHaveLength(1)
    // Organic has a gap at Wed -> two closed area polygons (Mon-Tue and Thu-Fri)
    expect(marks(view, 'area')[0]!.d.match(/Z/g)).toHaveLength(2)
    expect(view.point(2).valueText).toBe('Wed: Organic No data, Paid 60')
    expect(view.point(2).marks).toHaveLength(1)
  })

  it('stacks area bands cumulatively with Total in readout and table', () => {
    const view = areaChartView({ ...traffic, stacked: true }, 'area-stacked')
    expect(marks(view, 'area')).toHaveLength(2)
    expect(view.table!.columns).toEqual(['Category', 'Organic', 'Paid', 'Total'])
    expect(view.table!.rows[4]!.cells).toEqual(['210', '70', '280'])
    expect(view.point(4).valueText).toBe('Fri: Organic 210, Paid 70, Total 280')
    // Axis covers the stacked peak (210 + 70 = 280)
    expect(Math.max(...leftTicks(view).map(Number))).toBeGreaterThanOrEqual(280)
  })

  it('handles an isolated single point between gaps in an area chart', () => {
    const view = areaChartView({
      label: 'Sparse',
      categories: ['A', 'B', 'C'],
      series: [{ name: 'Metric', values: [null, 42, null] }],
    }, 'area-one')
    // No 2-point polygon, but marker remains visible
    expect(marks(view, 'area')).toHaveLength(0)
    expect(marks(view, 'marker')).toHaveLength(1)
    expect(view.point(1).valueText).toBe('B: 42')
  })
})

describe('570: combo chart (line and bars, optional second axis)', () => {
  it('uses one value axis by default and draws bars behind lines', () => {
    const view = comboChartView({
      label: 'Sales vs forecast',
      categories: ['Jan', 'Feb', 'Mar'],
      series: [
        { name: 'Actual', type: 'bar', values: [100, 140, 120] },
        { name: 'Forecast', type: 'line', values: [110, 130, 135] },
      ],
    }, 'combo-single')
    expect(view.type).toBe('combo')
    expect(leftTicks(view).length).toBeGreaterThan(1)
    expect(rightTicks(view)).toEqual([])
    expect(axisTitles(view)).toEqual([])
    const barIndex = view.marks.findIndex(mark => mark.kind === 'bar')
    const lineIndex = view.marks.findIndex(mark => mark.kind === 'line')
    expect(barIndex).toBeGreaterThanOrEqual(0)
    expect(lineIndex).toBeGreaterThan(barIndex)
    expect(view.point(1).valueText).toBe('Feb: Actual 140, Forecast 130')
  })

  it('renders a clearly labelled second axis with its own scale and formatter', () => {
    const view = comboChartView({
      label: 'Orders and conversion',
      categories: ['Jan', 'Feb', 'Mar'],
      primaryAxisLabel: 'Orders',
      secondaryAxisLabel: 'Conversion rate',
      formatSecondaryValue: v => `${v}%`,
      series: [
        { name: 'Orders', type: 'bar', values: [400, 520, 480] },
        { name: 'Conversion', type: 'line', axis: 'secondary', values: [3.2, 4.1, 3.8] },
      ],
    }, 'combo-dual')
    expect(leftTicks(view).length).toBeGreaterThan(1)
    expect(rightTicks(view).length).toBeGreaterThan(1)
    expect(rightTicks(view).every(tick => tick.endsWith('%'))).toBe(true)
    expect(axisTitles(view).map(({ text }) => text)).toEqual(['Orders', 'Conversion rate'])
    expect(view.imageLabel).toContain('Orders')
    expect(view.imageLabel).toContain('Conversion rate')
    expect(view.point(1).valueText).toContain('520')
    expect(view.point(1).valueText).toContain('4.1%')
    expect(view.table!.rows[1]!.cells).toEqual(['520', '4.1%'])
  })

  it('auto-labels both axes when a secondary series is used without explicit axis titles', () => {
    const view = comboChartView({
      label: 'Visits and bounce',
      categories: ['W1', 'W2'],
      series: [
        { name: 'Visits', type: 'bar', values: [1200, 1500] },
        { name: 'Bounce', type: 'line', axis: 'secondary', values: [42, 38] },
      ],
    }, 'combo-auto')
    expect(axisTitles(view).map(({ text }) => text)).toEqual(['Visits', 'Bounce'])
  })
})

describe('571: target line and marked range', () => {
  it('draws target lines and marked ranges and names them in legend, readout, and data table', () => {
    const view = lineChartView({
      label: 'Response time',
      categories: ['Mon', 'Tue', 'Wed'],
      series: [{ name: 'Latency', values: [140, 185, 220] }],
      targets: [{ label: 'SLA limit', value: 250 }],
      ranges: [{ label: 'Healthy zone', from: 100, to: 180 }],
      formatValue: v => `${v} ms`,
    }, 'ann')
    // Range behind data, target above data
    const rangeIdx = view.marks.findIndex(mark => mark.kind === 'range')
    const lineIdx = view.marks.findIndex(mark => mark.kind === 'line')
    const targetIdx = view.marks.findIndex(mark => mark.kind === 'target')
    expect(rangeIdx).toBeGreaterThanOrEqual(0)
    expect(lineIdx).toBeGreaterThan(rangeIdx)
    expect(targetIdx).toBeGreaterThan(lineIdx)
    // Scale widened to include target 250
    expect(leftTicks(view).at(-1)).toMatch(/250|300/)
    // Legend names series + marked range + target line even for a single series
    expect(view.legend.map(({ label, value }) => [label, value])).toEqual([
      ['Latency', undefined],
      ['Healthy zone', '100 ms–180 ms'],
      ['SLA limit', '250 ms'],
    ])
    // Readout names them
    expect(view.point(1).valueText).toContain('Healthy zone 100 ms–180 ms')
    expect(view.point(1).valueText).toContain('SLA limit 250 ms')
    expect(view.point(1).rows.map(({ label }) => label)).toContain('Healthy zone')
    expect(view.point(1).rows.map(({ label }) => label)).toContain('SLA limit')
    // Data table includes them
    expect(view.table!.columns).toEqual(['Category', 'Latency', 'Healthy zone', 'SLA limit'])
    expect(view.table!.rows[0]!.cells).toEqual(['140 ms', '100 ms–180 ms', '250 ms'])
  })

  it('normalizes reversed range bounds and ignores non-finite annotations', () => {
    const view = barChartView({
      label: 'Scores',
      categories: ['A', 'B'],
      series: [{ name: 'Score', values: [75, 82] }],
      ranges: [
        { label: 'Pass band', from: 90, to: 60 },
        { label: 'Broken', from: NaN, to: 100 },
      ],
      targets: [{ label: 'Invalid', value: Infinity }],
    }, 'ann-edge')
    expect(marks(view, 'range')).toHaveLength(1)
    expect(marks(view, 'target')).toHaveLength(0)
    expect(view.legend.find(({ label }) => label === 'Pass band')?.value).toBe('60–90')
  })
})

describe('577: several small charts with one scale', () => {
  it('applies one shared scale and consistent series colors across panels, with a shared legend', () => {
    const view = smallMultiplesView({
      label: 'Regional revenue',
      description: 'Quarterly totals in thousands',
      type: 'bar',
      categories: ['Q1', 'Q2', 'Q3'],
      targets: [{ label: 'Goal', value: 300 }],
      panels: [
        { key: 'kyiv', label: 'Kyiv', series: [{ name: 'Online', values: [280, 340, 390] }, { name: 'Store', values: [120, 140, 160] }] },
        { key: 'lviv', label: 'Lviv', series: [{ name: 'Online', values: [40, 55, 62] }, { name: 'Store', values: [20, 25, 30] }] },
        { key: 'odesa', label: 'Odesa', series: [{ name: 'Online', values: [null, null, null] }, { name: 'Store', values: [null, null, null] }] },
      ],
    }, 'multi')
    expect(view.domain).toEqual({ min: 0, max: 390 })
    // Shared legend hoisted (Online, Store, Goal)
    expect(view.legend.map(({ label }) => label)).toEqual(['Online', 'Store', 'Goal'])
    expect(view.patterns).toHaveLength(1)

    const kyiv = view.panels[0]!.create('kyiv', 260)
    const lviv = view.panels[1]!.create('lviv', 260)
    const odesa = view.panels[2]!.create('odesa', 260)
    // Kyiv and Lviv have identical y-axis ticks despite Lviv peaking at 62
    expect(leftTicks(kyiv)).toEqual(leftTicks(lviv))
    expect(Math.max(...leftTicks(lviv).map(Number))).toBeGreaterThanOrEqual(390)
    // Panel legends are hidden because the group renders the shared legend
    expect(kyiv.legend).toEqual([])
    expect(lviv.legend).toEqual([])
    // Empty panel shows its own empty message
    expect(odesa.empty).toBe('No data to display')
  })

  it('returns undefined domain and group empty message when all panels have no data', () => {
    const panels = [{ label: 'A', series: [{ name: 'S', values: [null] }] }]
    expect(sharedChartDomain(panels)).toBeUndefined()
    const view = smallMultiplesView({ label: 'Empty group', categories: ['Q1'], panels }, 'multi-empty')
    expect(view.empty).toBe('No data to display')
  })
})

describe('581: comparison with the previous period', () => {
  it('aligns previous period by position and puts the difference in readout and data table', () => {
    const view = lineChartView({
      label: 'Monthly orders',
      categories: ['Jan', 'Feb', 'Mar', 'Apr'],
      series: [{ name: 'Orders', values: [120, 150, 140, 50] }],
      comparison: {
        label: 'Last year',
        categories: ['Jan 2025', 'Feb 2025', 'Mar 2025', 'Apr 2025'],
        series: [{ name: 'Orders', values: [100, 150, 160, 0] }],
      },
    }, 'cmp-line')

    expect(marks(view, 'comparison-line')).toHaveLength(1)
    expect(marks(view, 'comparison-marker')).toHaveLength(1)
    expect(view.legend.map(({ label }) => label)).toEqual(['Orders', 'Last year'])

    // Jan: 120 vs 100 -> +20 (+20%)
    const jan = view.point(0)
    expect(jan.title).toBe('Jan vs Jan 2025')
    expect(jan.valueText).toBe('Jan vs Jan 2025: 120, Last year 100, Change +20 (+20%)')
    expect(jan.rows.map(({ label, value }) => [label, value])).toEqual([
      ['Orders', '120'],
      ['Last year', '100'],
      ['Change', '+20 (+20%)'],
    ])

    // Feb: 150 vs 150 -> 0 (0%)
    expect(view.point(1).valueText).toContain('Change 0 (0%)')
    // Mar: 140 vs 160 -> -20 (-12.5%)
    expect(view.point(2).valueText).toContain('Change -20 (-12.5%)')
    // Apr: 50 vs 0 -> +50 (no division-by-zero percent)
    expect(view.point(3).valueText).toBe('Apr vs Apr 2025: 50, Last year 0, Change +50')

    // Data table exposes current, previous, and Change columns
    expect(view.table!.columns).toEqual(['Category', 'Orders', 'Last year', 'Change'])
    expect(view.table!.rows[0]).toEqual({ key: '0', header: 'Jan vs Jan 2025', cells: ['120', '100', '+20 (+20%)'] })
  })

  it('supports paired comparison bars and Ukrainian localized labels', () => {
    const view = barChartView({
      label: 'Продажі',
      locale: 'uk',
      categories: ['Січ', 'Лют'],
      series: [{ name: 'Онлайн', values: [200, null] }],
      comparison: {
        label: 'Минулий рік',
        series: [{ name: 'Онлайн', values: [160, 180] }],
      },
      labels: {
        change: 'Зміна',
        missing: 'Немає даних',
        dataTable: 'Таблиця даних',
      },
    }, 'cmp-bar-uk')
    expect(marks(view, 'bar')).toHaveLength(1)
    expect(marks(view, 'comparison-bar')).toHaveLength(1)
    expect(view.point(0).valueText).toContain('Зміна')
    expect(view.point(0).valueText).toContain('+40')
    expect(view.point(1).valueText).toContain('Немає даних')
    expect(view.table!.rows[1]!.cells[2]).toBe('–')
  })
})
