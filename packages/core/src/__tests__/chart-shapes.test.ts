import { describe, expect, it } from 'vitest'
import { computeHistogramBins, histogramView } from '../histogram.js'
import { scatterChartView } from '../scatter-chart.js'
import { gaugeView } from '../gauge.js'
import { funnelChartView } from '../funnel-chart.js'
import { squarifyTreemap, treemapView } from '../treemap.js'
import { LiveChartBuffer, liveChartView, stabilizeLiveDomain } from '../live-chart.js'

describe('histogram', () => {
  it('bins continuous data with automatic, explicit count, and explicit edges rules', () => {
    const values = [42, 55, 61, 64, 68, 71, 74, 78, 82, 85, 89, 94, null, NaN, Infinity]
    const auto = computeHistogramBins(values)
    expect(auto.validCount).toBe(12)
    expect(auto.missingCount).toBe(3)
    expect(auto.bins.reduce((sum, bin) => sum + bin.count, 0)).toBe(12)

    const fixed = computeHistogramBins(values, { bins: 4, min: 40, max: 100 })
    expect(fixed.bins).toHaveLength(4)
    expect(fixed.bins.map(b => b.count)).toEqual([1, 4, 4, 3])
    expect(fixed.bins.reduce((sum, b) => sum + b.share, 0)).toBeCloseTo(1, 5)

    const customEdges = computeHistogramBins([5, 15, 25, 95], { binEdges: [0, 20, 50, 100] })
    expect(customEdges.bins.map(b => b.count)).toEqual([2, 1, 1])

    const sturges = computeHistogramBins(values, { bins: 'sturges' })
    const scott = computeHistogramBins(values, { bins: 'scott' })
    expect(sturges.bins.length).toBeGreaterThanOrEqual(2)
    expect(scott.bins.length).toBeGreaterThanOrEqual(2)
  })

  it('handles empty, single, identical, negative, density, and zoomed views cleanly', () => {
    const empty = histogramView({ label: 'Empty', values: [null, undefined] }, 'h0')
    expect(empty.count).toBe(0)
    expect(empty.empty).toBe('No data to display')
    expect(empty.table).toBeUndefined()

    const same = histogramView({ label: 'Constant', values: [7, 7, 7] }, 'h1')
    expect(same.count).toBe(1)
    expect(same.table!.rows).toHaveLength(1)

    const neg = histogramView({
      label: 'Temperature',
      values: [-12, -8, -4, -1, 2, 5, 9, 14],
      bins: 4,
      density: true,
      locale: 'uk',
    }, 'h2')
    expect(neg.table!.columns).toEqual(['Bin', 'Count', 'Share', 'Density'])
    expect(neg.marks.some(m => m.kind === 'bar')).toBe(true)

    const full = histogramView({ label: 'Zoom', values: Array.from({ length: 100 }, (_, i) => i), bins: 10, zoomable: true }, 'h3')
    const zoomed = histogramView(
      { label: 'Zoom', values: Array.from({ length: 100 }, (_, i) => i), bins: 10, zoomable: true },
      'h3',
      640,
      { x: 0.2, y: 0, scaleX: 2.5, scaleY: 1 },
    )
    expect(full.count).toBe(10)
    expect(zoomed.count).toBeLessThan(full.count)
    expect(zoomed.count).toBeGreaterThan(0)
  })
})

describe('scatter chart', () => {
  const sample = {
    label: 'Study hours vs score',
    xLabel: 'Hours',
    yLabel: 'Score',
    zoomable: true,
    series: [
      {
        name: 'Day group',
        points: [
          { x: 2, y: 62, size: 12, label: 'Group A' },
          { x: 5, y: 78, size: 24, label: 'Group B' },
          { x: 8, y: 91, size: 18, label: 'Group C' },
        ],
      },
      {
        name: 'Evening group',
        points: [
          { x: 3, y: 68, size: 15, label: 'Group D' },
          { x: 6, y: 84, size: 30, label: 'Group E' },
          { x: null, y: 50, label: 'Invalid' },
        ],
      },
    ],
  }

  it('assigns distinct marker shapes per series, supports 2D keyboard moves, and zooms axes', () => {
    const view = scatterChartView(sample, 's1', 600)
    expect(view.count).toBe(5)
    expect(view.legend).toHaveLength(2)
    expect(view.legend[0]!.marks[0]!.d).not.toBe(view.legend[1]!.marks[0]!.d)
    expect(view.table!.columns).toEqual(['Item', 'Series', 'Hours', 'Score', 'Size'])
    expect(view.table!.rows).toHaveLength(5)
    // Points sorted by X: Group A (x=2), Group D (x=3), Group B (x=5), Group E (x=6), Group C (x=8)
    expect(view.point(0).title).toBe('Group A')
    expect(view.point(4).title).toBe('Group C')
    expect(view.move!(0, 'ArrowRight', false)).toBe(1)
    expect(view.move!(0, 'ArrowUp', false)).not.toBe(0)
    expect(view.move!(2, 'End', false)).toBe(4)
    expect(view.move!(2, 'Home', false)).toBe(0)

    const zoomed = scatterChartView(sample, 's1', 600, { x: 0.4, y: 0, scaleX: 2, scaleY: 2 })
    expect(zoomed.count).toBeLessThan(view.count)
    expect(zoomed.count).toBeGreaterThan(0)
  })

  it('handles empty and single-point datasets without NaN paths', () => {
    const empty = scatterChartView({ label: 'Empty', series: [] }, 's0')
    expect(empty.count).toBe(0)
    expect(empty.empty).toBe('No data to display')

    const one = scatterChartView({ label: 'Single', series: [{ name: 'Only', points: [{ x: 10, y: 20 }] }] }, 's2')
    expect(one.count).toBe(1)
    expect(one.marks.map(m => m.d).join(' ')).not.toMatch(/NaN|Infinity/)
  })
})

describe('gauge', () => {
  it('draws track, textured zones, value arc, needle, target, native meter, and data table', () => {
    const view = gaugeView({
      label: 'Server load',
      value: 72,
      min: 0,
      max: 100,
      unit: '%',
      target: 80,
      zones: [
        { from: 0, to: 60, label: 'Normal', color: 2 },
        { from: 60, to: 85, label: 'Elevated', color: 4 },
        { from: 85, to: 100, label: 'Critical', color: 5 },
      ],
    }, 'g1')

    expect(view.meter).toEqual({
      value: 72,
      min: 0,
      max: 100,
      label: 'Server load',
      valueText: 'Server load: 72 % (72%), Elevated, Target 80 %',
    })
    expect(view.marks.some(m => m.kind === 'track')).toBe(true)
    expect(view.marks.some(m => m.kind === 'needle')).toBe(true)
    expect(view.marks.some(m => m.kind === 'target')).toBe(true)
    expect(view.patterns.length).toBeGreaterThanOrEqual(2)
    expect(view.legend.map(item => item.label)).toEqual(['Normal', 'Elevated', 'Critical'])
    expect(view.count).toBe(4) // Current value + 3 zones
    expect(view.point(0).valueText).toContain('Elevated')
    expect(view.point(2).title).toBe('Elevated')
    expect(view.table!.rows.some(r => r.cells[0] === 'Elevated')).toBe(true)
  })

  it('handles missing values and clamps out-of-range needle while preserving reported value', () => {
    const empty = gaugeView({ label: 'Offline', value: null }, 'g0')
    expect(empty.count).toBe(0)
    expect(empty.meter).toBeUndefined()
    expect(empty.empty).toBe('No data to display')

    const over = gaugeView({ label: 'Pressure', value: 135, min: 0, max: 100, unit: 'kPa' }, 'g2')
    expect(over.meter!.value).toBe(100)
    expect(over.point(0).valueText).toContain('135 kPa')
    expect(over.marks.map(m => m.d).join(' ')).not.toMatch(/NaN|Infinity/)
  })
})

describe('funnel chart', () => {
  it('computes step conversion and share of first step with distinct textures per stage', () => {
    const view = funnelChartView({
      label: 'Admissions funnel',
      stages: [
        { label: 'Visitors', value: 1000 },
        { label: 'Applications', value: 400 },
        { label: 'Admitted', value: 200 },
        { label: 'Enrolled', value: 150 },
      ],
    }, 'f1', 640)

    expect(view.count).toBe(4)
    expect(view.marks.filter(m => m.kind === 'stage')).toHaveLength(4)
    expect(view.patterns.length).toBeGreaterThanOrEqual(3)
    expect(view.table!.columns).toEqual(['Stage', 'Value', 'Step conversion', 'Of first step'])
    expect(view.table!.rows.map(r => [r.header, ...r.cells])).toEqual([
      ['Visitors', '1,000', '100%', '100%'],
      ['Applications', '400', '40%', '40%'],
      ['Admitted', '200', '50%', '20%'],
      ['Enrolled', '150', '75%', '15%'],
    ])
    expect(view.move!(0, 'ArrowDown', false)).toBe(1)
    expect(view.move!(3, 'Home', false)).toBe(0)
    expect(view.indexAt(320, 30)).toBe(0)
  })

  it('handles empty, single, and missing stages cleanly', () => {
    expect(funnelChartView({ label: 'Empty', stages: [] }, 'f0').empty).toBe('No data to display')
    const partial = funnelChartView({
      label: 'Partial',
      stages: [{ label: 'Start', value: 100 }, { label: 'Gap', value: null }, { label: 'Zero', value: 0 }],
    }, 'f2')
    expect(partial.table!.rows[1]!.cells).toEqual(['No data', '–', '–'])
    expect(partial.table!.rows[2]!.cells).toEqual(['0', '–', '0%'])
  })
})

describe('treemap', () => {
  it('squarifies items with exact total area, zero overlap, group textures, and 2D spatial navigation', () => {
    const leaves = [
      { key: 'a', label: 'A', value: 50, positive: 50 },
      { key: 'b', label: 'B', value: 30, positive: 30 },
      { key: 'c', label: 'C', value: 15, positive: 15 },
      { key: 'd', label: 'D', value: 5, positive: 5 },
    ]
    const rects = squarifyTreemap(leaves, { x: 0, y: 0, width: 400, height: 200 })
    expect(rects).toHaveLength(4)
    const totalArea = rects.reduce((sum, r) => sum + r.width * r.height, 0)
    expect(totalArea).toBeCloseTo(400 * 200, 3)

    // Verify no two rectangles overlap.
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i]!
        const b = rects[j]!
        const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
        const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
        expect(overlapX <= 1e-6 || overlapY <= 1e-6).toBe(true)
      }
    }

    const view = treemapView({
      label: 'Department budget',
      zoomable: true,
      items: [
        { label: 'Engineering', children: [{ label: 'Cloud', value: 420 }, { label: 'Hardware', value: 180 }] },
        { label: 'Research', children: [{ label: 'Labs', value: 260 }, { label: 'Library', value: 140 }, { label: 'Draft', value: 0 }] },
      ],
    }, 't1', 600)
    expect(view.count).toBe(4) // Positive tiles
    expect(view.table!.rows).toHaveLength(5) // Zero item stays in table
    expect(view.table!.columns).toEqual(['Item', 'Group', 'Value', 'Share'])
    expect(view.patterns.length).toBeGreaterThanOrEqual(1)
    expect(view.shapeLabels.length).toBeGreaterThanOrEqual(4)
    expect(view.indexAt(100, 100)).toBeDefined()
    expect(view.move!(0, 'ArrowRight', false)).not.toBe(0)

    const zoomed = treemapView(
      { label: 'Budget', zoomable: true, items: [{ label: 'Cloud', value: 420 }, { label: 'Labs', value: 260 }] },
      't2',
      600,
      { x: 0.25, y: 0.25, scaleX: 2, scaleY: 2 },
    )
    expect(zoomed.viewBox).toBe('150 80 300 160')
  })
})

describe('live chart without jumping', () => {
  it('stabilizes Y-axis domain: expands with headroom, holds steady on noise, shrinks gently', () => {
    const initial = stabilizeLiveDomain([45, 50, 55])
    expect(initial[0]).toBeLessThan(45)
    expect(initial[1]).toBeGreaterThan(55)

    // Small noise inside the band must NOT move the domain at all (zero jumping!).
    const steady = stabilizeLiveDomain([46, 51, 54], { previousDomain: initial })
    expect(steady).toEqual(initial)

    // A sudden spike expands immediately with headroom.
    const spiked = stabilizeLiveDomain([48, 52, 120], { previousDomain: initial })
    expect(spiked[1]).toBeGreaterThan(120)

    // After spike subsides, shrinkRate=0 holds high-water mark; shrinkRate>0 eases gently without jumping down to dataMax.
    const locked = stabilizeLiveDomain([48, 50, 52], { previousDomain: spiked, shrinkRate: 0 })
    expect(locked).toEqual(spiked)
    const eased = stabilizeLiveDomain([48, 50, 52], { previousDomain: spiked, shrinkRate: 0.1 })
    expect(eased[1]).toBeLessThan(spiked[1])
    expect(eased[1]).toBeGreaterThan(100)
  })

  it('buffers streaming samples while paused and flushes on resume', () => {
    const buffer = new LiveChartBuffer([{ name: 'CPU' }, { name: 'Memory' }], { windowSize: 3 })
    buffer.push('10:00', [20, 40])
    buffer.push('10:01', [25, 42])
    buffer.push('10:02', [30, 44])
    expect(buffer.snapshot().categories).toEqual(['10:00', '10:01', '10:02'])

    buffer.pause()
    buffer.push('10:03', [35, 45])
    buffer.push('10:04', [40, 46])
    expect(buffer.isPaused()).toBe(true)
    expect(buffer.pendingCount()).toBe(2)
    // Visible window did not shift while paused.
    expect(buffer.snapshot().categories).toEqual(['10:00', '10:01', '10:02'])

    buffer.resume()
    expect(buffer.isPaused()).toBe(false)
    expect(buffer.pendingCount()).toBe(0)
    expect(buffer.snapshot().categories).toEqual(['10:02', '10:03', '10:04'])
  })

  it('keeps fixed Y-axis gutter width across value scale changes', () => {
    const small = liveChartView({
      label: 'Latency',
      categories: ['1s', '2s', '3s'],
      series: [{ name: 'API', values: [12, 15, 14] }],
      windowSize: 10,
    }, 'l1', 600)
    const larger = liveChartView({
      label: 'Latency',
      categories: ['1s', '2s', '3s'],
      series: [{ name: 'API', values: [120, 150, 140] }],
      windowSize: 10,
    }, 'l1', 600, undefined, small.domain)
    const leftSmall = Number(/M([\d.]+)/.exec(small.grid[0]!.d)![1])
    const leftLarger = Number(/M([\d.]+)/.exec(larger.grid[0]!.d)![1])
    expect(leftSmall).toBe(leftLarger)
    expect(larger.toolbar.live).toBe(true)
  })
})
