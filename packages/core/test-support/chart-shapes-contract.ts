import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { HistogramOptions } from '../src/histogram.js'
import type { ScatterChartOptions } from '../src/scatter-chart.js'
import type { GaugeOptions } from '../src/gauge.js'
import type { FunnelChartOptions } from '../src/funnel-chart.js'
import type { TreemapOptions } from '../src/treemap.js'
import type { LiveChartOptions } from '../src/live-chart.js'

export type ChartShapeTestProps =
  | ({ kind: 'histogram' } & HistogramOptions)
  | ({ kind: 'scatter-chart' } & ScatterChartOptions)
  | ({ kind: 'gauge' } & GaugeOptions)
  | ({ kind: 'funnel-chart' } & FunnelChartOptions)
  | ({ kind: 'treemap' } & TreemapOptions)
  | ({ kind: 'live-chart' } & LiveChartOptions & { onPausedChange?: (paused: boolean) => void })

export interface ChartShapeTestView {
  container: HTMLElement
  update: (props: ChartShapeTestProps) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

export const examScores: ChartShapeTestProps = {
  kind: 'histogram',
  label: 'Exam scores',
  description: 'Points out of 100',
  values: [52, 58, 63, 67, 71, 74, 78, 82, 86, 91, 95],
  bins: 4,
  min: 50,
  max: 100,
  exportable: true,
}

export const studyScatter: ChartShapeTestProps = {
  kind: 'scatter-chart',
  label: 'Study hours vs score',
  xLabel: 'Hours',
  yLabel: 'Score',
  zoomable: true,
  exportable: true,
  series: [
    { name: 'Day', points: [{ x: 2, y: 62, label: 'CS-21' }, { x: 6, y: 84, label: 'CS-22' }] },
    { name: 'Evening', points: [{ x: 4, y: 74, label: 'EC-21' }, { x: 8, y: 92, label: 'EC-22' }] },
  ],
}

export const cpuGauge: ChartShapeTestProps = {
  kind: 'gauge',
  label: 'Server load',
  value: 74,
  min: 0,
  max: 100,
  unit: '%',
  target: 80,
  zones: [
    { from: 0, to: 60, label: 'Normal', color: 2 },
    { from: 60, to: 85, label: 'Elevated', color: 4 },
    { from: 85, to: 100, label: 'Critical', color: 5 },
  ],
}

export const admissionsFunnel: ChartShapeTestProps = {
  kind: 'funnel-chart',
  label: 'Admissions funnel',
  stages: [
    { label: 'Visitors', value: 1000 },
    { label: 'Applications', value: 400 },
    { label: 'Enrolled', value: 150 },
  ],
}

export const budgetTreemap: ChartShapeTestProps = {
  kind: 'treemap',
  label: 'Department budget',
  zoomable: true,
  items: [
    { label: 'Engineering', children: [{ label: 'Cloud', value: 420 }, { label: 'Hardware', value: 180 }] },
    { label: 'Research', children: [{ label: 'Labs', value: 260 }, { label: 'Library', value: 140 }] },
  ],
}

export const latencyLive: Extract<ChartShapeTestProps, { kind: 'live-chart' }> = {
  kind: 'live-chart',
  label: 'API latency',
  categories: ['10:00', '10:01', '10:02', '10:03'],
  series: [
    { name: 'p50', values: [42, 44, 41, 45] },
    { name: 'p95', values: [95, 98, 92, 97] },
  ],
  windowSize: 8,
  zoomable: true,
  exportable: true,
}

/** Shared cross-adapter contract for Histogram, ScatterChart, Gauge, FunnelChart, Treemap, and LiveChart. */
export function chartShapesContract(
  adapter: string,
  mount: (props: ChartShapeTestProps, host: HTMLElement) => ChartShapeTestView | Promise<ChartShapeTestView>,
) {
  describe(`${adapter} chart shapes`, () => {
    const views: ChartShapeTestView[] = []
    const observers = new Set<{ callback: ResizeObserverCallback; target?: Element }>()

    beforeEach(() => {
      vi.stubGlobal('ResizeObserver', class {
        private readonly record: { callback: ResizeObserverCallback; target?: Element }
        constructor(callback: ResizeObserverCallback) { this.record = { callback } }
        observe(target: Element) { this.record.target = target; observers.add(this.record) }
        unobserve() { observers.delete(this.record) }
        disconnect() { observers.delete(this.record) }
      })
    })
    afterEach(async () => {
      for (const view of views.splice(0)) await view.destroy()
      document.body.replaceChildren()
      observers.clear()
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
    })

    const setup = async (props: ChartShapeTestProps, parent: HTMLElement = document.body) => {
      const host = document.createElement('div')
      parent.append(host)
      const view = await mount(props, host)
      views.push(view)
      await view.flush()
      const find = <T extends Element = HTMLElement>(selector: string) => view.container.querySelector<T>(selector)
      const all = <T extends Element = HTMLElement>(selector: string) => [...view.container.querySelectorAll<T>(selector)]
      const cursor = () => find<HTMLInputElement>('.chart-cursor')!
      return {
        view,
        find,
        all,
        cursor,
        click: async (selector: string) => {
          find<HTMLElement>(selector)!.click()
          await view.flush()
        },
        focus: async () => { cursor().focus(); await view.flush() },
        press: async (key: string, init: KeyboardEventInit = {}) => {
          const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
          cursor().dispatchEvent(event)
          await view.flush()
          return event.defaultPrevented
        },
        move: async (index: number) => {
          cursor().value = String(index)
          cursor().dispatchEvent(new Event('input', { bubbles: true }))
          await view.flush()
        },
      }
    }

    it('renders Histogram with accessible table, keyboard cursor, and form isolation', async () => {
      const form = document.createElement('form')
      document.body.append(form)
      const { find, all, cursor, focus, move } = await setup(examScores, form)
      expect(find('figure.chart')!.dataset.type).toBe('histogram')
      expect(find('svg.chart-image')!.getAttribute('aria-label')).toContain('Exam scores. Histogram')
      expect(find('.chart-mark[data-kind="bar"]')).not.toBeNull()
      expect(cursor().form).toBeNull()
      expect([...new FormData(form)]).toEqual([])
      expect(all('tbody tr')).toHaveLength(4)

      await focus()
      await move(2)
      expect(cursor().getAttribute('aria-valuetext')).toContain('75')
      expect(find('.chart-tooltip')).not.toBeNull()
    })

    it('renders ScatterChart with distinct marker shapes, zoom controls, and CSV/SVG export', async () => {
      const createObjectURL = vi.fn(() => 'blob:test')
      const revokeObjectURL = vi.fn()
      vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL })
      const downloads: string[] = []
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
        downloads.push(this.download)
      })

      const { find, all, cursor, focus, press, click } = await setup(studyScatter)
      expect(find('figure.chart')!.dataset.type).toBe('scatter')
      const [firstMarker, secondMarker] = all('.chart-legend-item .chart-mark[data-kind="marker"]')
      expect(firstMarker!.getAttribute('d')).not.toBe(secondMarker!.getAttribute('d'))
      expect(all('tbody tr')).toHaveLength(4)

      await focus()
      expect(cursor().getAttribute('aria-valuetext')).toContain('CS-21')
      await press('ArrowRight')
      expect(cursor().getAttribute('aria-valuetext')).toContain('EC-21')

      // Zoom buttons + keyboard reset
      await click('[data-chart-action="zoom-in"]')
      expect(find('.chart-zoom-badge')!.textContent).toContain('150%')
      await click('[data-chart-action="zoom-reset"]')
      expect(find('.chart-zoom-badge')).toBeNull()

      // Export CSV and SVG buttons
      await click('[data-chart-action="export-csv"]')
      await click('[data-chart-action="export-svg"]')
      expect(downloads).toEqual(['study-hours-vs-score.csv', 'study-hours-vs-score.svg'])
      expect(find('.chart-live-status')!.textContent).toContain('SVG')
    })

    it('renders Gauge with native meter, textured zones, target marker, and table', async () => {
      const { find, all } = await setup(cpuGauge)
      expect(find('figure.chart')!.dataset.type).toBe('gauge')
      const meter = find<HTMLMeterElement>('meter.chart-meter-native')!
      expect(meter).not.toBeNull()
      expect(meter.value).toBe(74)
      expect(meter.min).toBe(0)
      expect(meter.max).toBe(100)
      expect(find('.chart-mark[data-kind="needle"]')).not.toBeNull()
      expect(find('.chart-mark[data-kind="target"]')).not.toBeNull()
      expect(all('pattern').length).toBeGreaterThanOrEqual(2)
      expect(all('.chart-legend-item')).toHaveLength(3)
      expect(find('table.chart-table')!.textContent).toContain('Elevated')
    })

    it('renders FunnelChart with textured stages, step conversion table, and keyboard moves', async () => {
      const { find, all, cursor, focus, press } = await setup(admissionsFunnel)
      expect(find('figure.chart')!.dataset.type).toBe('funnel')
      expect(all('.chart-image .chart-mark[data-kind="stage"]')).toHaveLength(3)
      expect(all('pattern').length).toBeGreaterThanOrEqual(2)
      expect(all('tbody tr')).toHaveLength(3)
      expect(all('tbody tr')[1]!.textContent).toContain('40%')

      await focus()
      expect(cursor().getAttribute('aria-valuetext')).toContain('Visitors')
      await press('ArrowDown')
      expect(cursor().getAttribute('aria-valuetext')).toContain('Applications')
    })

    it('renders Treemap with squarified tiles, textures, 2D keyboard moves, and zoomable viewBox', async () => {
      const { find, all, cursor, focus, press, click } = await setup(budgetTreemap)
      expect(find('figure.chart')!.dataset.type).toBe('treemap')
      expect(all('.chart-image .chart-mark[data-kind="tile"]')).toHaveLength(4)
      expect(all('pattern').length).toBeGreaterThanOrEqual(1)
      expect(all('tbody tr')).toHaveLength(4)

      await focus()
      const initial = cursor().getAttribute('aria-valuetext')
      await press('ArrowRight')
      expect(cursor().getAttribute('aria-valuetext')).not.toBe(initial)

      const beforeViewBox = find('svg.chart-image')!.getAttribute('viewBox')
      await click('[data-chart-action="zoom-in"]')
      expect(find('svg.chart-image')!.getAttribute('viewBox')).not.toBe(beforeViewBox)
    })

    it('renders LiveChart with pause/resume control, live updates, and observer cleanup', async () => {
      const pausedCalls: boolean[] = []
      const { view, find, click } = await setup({ ...latencyLive, onPausedChange: p => pausedCalls.push(p) })
      expect(find('figure.chart')!.dataset.type).toBe('live')
      const pauseBtn = find<HTMLButtonElement>('[data-chart-action="toggle-pause"]')!
      expect(pauseBtn.getAttribute('aria-pressed')).toBe('false')
      await click('[data-chart-action="toggle-pause"]')
      expect(find<HTMLButtonElement>('[data-chart-action="toggle-pause"]')!.getAttribute('aria-pressed')).toBe('true')
      expect(pausedCalls).toEqual([true])

      await view.update({
        ...latencyLive,
        categories: ['10:01', '10:02', '10:03', '10:04'],
        series: [
          { name: 'p50', values: [44, 41, 45, 43] },
          { name: 'p95', values: [98, 92, 97, 94] },
        ],
      })
      await view.flush()
      expect(find('table.chart-table')!.textContent).toContain('10:04')

      expect(observers.size).toBe(1)
      views.splice(0)
      await view.destroy()
      expect(observers.size).toBe(0)
    })
  })
}
