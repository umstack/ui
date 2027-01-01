import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { I18nConfig } from '../src/i18n/context.js'
import { de } from '../src/locales/de.js'
import { uk } from '../src/locales/uk.js'
import type { HistogramOptions } from '../src/histogram.js'
import type { ScatterChartOptions } from '../src/scatter-chart.js'
import type { GaugeOptions } from '../src/gauge.js'
import type { FunnelChartOptions } from '../src/funnel-chart.js'
import type { TreemapOptions } from '../src/treemap.js'
import type { RadarChartOptions } from '../src/radar-chart.js'
import type { SankeyChartOptions } from '../src/sankey-chart.js'
import type { CandlestickChartOptions } from '../src/candlestick-chart.js'
import type { SunburstChartOptions } from '../src/sunburst-chart.js'
import type { LiveChartOptions } from '../src/live-chart.js'
import type { InteractiveChartOptions } from '../src/interactive-chart.js'

export type ChartShapeTestProps = {
  onExport?: (format: 'svg' | 'png' | 'csv', filename: string) => void
  /** Puts the chart inside the localization provider of the adapter. */
  language?: I18nConfig
} & (
  | ({ kind: 'histogram' } & HistogramOptions)
  | ({ kind: 'scatter-chart' } & ScatterChartOptions)
  | ({ kind: 'gauge' } & GaugeOptions)
  | ({ kind: 'funnel-chart' } & FunnelChartOptions)
  | ({ kind: 'treemap' } & TreemapOptions)
  | ({ kind: 'radar-chart' } & RadarChartOptions)
  | ({ kind: 'sankey-chart' } & SankeyChartOptions)
  | ({ kind: 'candlestick-chart' } & CandlestickChartOptions)
  | ({ kind: 'sunburst-chart' } & SunburstChartOptions)
  | ({ kind: 'live-chart' } & LiveChartOptions & { onPausedChange?: (paused: boolean) => void })
  | ({ kind: 'interactive-chart' } & InteractiveChartOptions)
)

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

export const supplierRadar = {
  kind: 'radar-chart',
  label: 'Supplier scores',
  categories: ['Price', 'Quality', 'Delivery', 'Support'],
  series: [
    { name: 'Nova', values: [80, 65, 90, 70] },
    { name: 'Orion', values: [60, 85, null, 75] },
  ],
  exportable: true,
} satisfies ChartShapeTestProps

export const applicantsSankey = {
  kind: 'sankey-chart',
  label: 'Applicants',
  links: [
    { source: 'Website', target: 'Applied', value: 400 },
    { source: 'Fair', target: 'Applied', value: 200 },
    { source: 'Applied', target: 'Enrolled', value: 250 },
    { source: 'Enrolled', target: 'Applied', value: 20 },
  ],
  zoomable: true,
  exportable: true,
} satisfies ChartShapeTestProps

export const sharePrice = {
  kind: 'candlestick-chart',
  label: 'Share price',
  items: [
    { label: 'Mon', open: 20, high: 26, low: 18, close: 24 },
    { label: 'Tue', open: 24, high: 25, low: 19, close: 21 },
    { label: 'Wed', open: null, high: null, low: null, close: null },
    { label: 'Thu', open: 21, high: 23, low: 20, close: 21 },
  ],
  zoomable: true,
} satisfies ChartShapeTestProps

export const spendingSunburst = {
  kind: 'sunburst-chart',
  label: 'Spending',
  items: [
    { label: 'Teaching', children: [{ label: 'Salaries', value: 60 }, { label: 'Books', value: 15 }] },
    { label: 'Campus', value: 25 },
  ],
} satisfies ChartShapeTestProps

export const latencyLive = {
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
} satisfies ChartShapeTestProps

export const applicationsChart = {
  kind: 'interactive-chart',
  label: 'Applications by month',
  categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
  series: [
    { name: 'Day', values: [1200, 1350.5, 1100, 1480, 1600, 1720, 1510, 1900] },
    { name: 'Evening', values: [300, 280, null, 350, 410, 390, 420, 460] },
  ],
  zoomable: true,
  exportable: true,
} satisfies ChartShapeTestProps

const nextLatency = {
  ...latencyLive,
  categories: ['10:01', '10:02', '10:03', '10:04'],
  series: [
    { name: 'p50', values: [44, 41, 45, 43] },
    { name: 'p95', values: [98, 92, 97, 94] },
  ],
} satisfies ChartShapeTestProps

/**
 * Shared cross-adapter contract for Histogram, ScatterChart, Gauge, FunnelChart, Treemap, RadarChart, SankeyChart, CandlestickChart,
 * SunburstChart, LiveChart, and InteractiveChart.
 */
export function chartShapesContract(
  adapter: string,
  mount: (props: ChartShapeTestProps, host: HTMLElement) => ChartShapeTestView | Promise<ChartShapeTestView>,
  /** An element cannot tell an absent `paused` attribute from `false`, so it owns its pause. */
  options: { controlledPause?: boolean } = {},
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
      const button = (action: string) => find<HTMLButtonElement>(`[data-chart-action="${action}"]`)
      return {
        button,
        act: async (action: string) => { button(action)!.click(); await view.flush() },
        update: async (next: ChartShapeTestProps) => { await view.update(next); await view.flush() },
        status: () => find('.chart-live-status')!,
        /** Let a download finish and show its result. */
        settle: async () => { for (let turn = 0; turn < 12; turn++) await Promise.resolve(); await view.flush() },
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
      const downloads = recordDownloads()
      const onExport = vi.fn()
      const { find, all, cursor, focus, press, click, settle, status } = await setup({ ...studyScatter, onExport })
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
      expect(find('.chart-badge')!.textContent).toBe('150%')
      await click('[data-chart-action="zoom-reset"]')
      expect(find('.chart-badge')).toBeNull()

      // Export CSV and SVG buttons
      await click('[data-chart-action="export-csv"]')
      await click('[data-chart-action="export-svg"]')
      await settle()
      expect(downloads.map(({ name }) => name)).toEqual(['study-hours-vs-score.csv', 'study-hours-vs-score.svg'])
      expect(status().textContent).toContain('SVG')
      expect(onExport.mock.calls).toEqual([['csv', 'study-hours-vs-score.csv'], ['svg', 'study-hours-vs-score.svg']])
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

    it('renders Treemap with squarified tiles, textures, 2D keyboard moves, and tiles that grow with the zoom', async () => {
      const { find, all, cursor, focus, press, click } = await setup(budgetTreemap)
      expect(find('figure.chart')!.dataset.type).toBe('treemap')
      expect(all('.chart-image .chart-mark[data-kind="tile"]')).toHaveLength(4)
      expect(all('pattern').length).toBeGreaterThanOrEqual(1)
      expect(all('tbody tr')).toHaveLength(4)

      await focus()
      const initial = cursor().getAttribute('aria-valuetext')
      await press('ArrowRight')
      expect(cursor().getAttribute('aria-valuetext')).not.toBe(initial)

      const tiles = () => all('.chart-image .chart-mark[data-kind="tile"]').map(tile => tile.getAttribute('d'))
      const before = tiles()
      await click('[data-chart-action="zoom-in"]')
      expect(tiles()).not.toEqual(before)
    })

    it('renders RadarChart with a shape per series, and reads and follows every value', async () => {
      const { find, all, cursor, focus, press, update } = await setup(supplierRadar)
      expect(find('figure.chart')!.dataset.type).toBe('radar')
      expect(find('svg.chart-image')!.getAttribute('aria-label')).toBe('Supplier scores. Radar chart with 2 series and 4 categories, values from 60 to 90')
      expect(all('.chart-image .chart-mark[data-kind="line"]')).toHaveLength(2)
      // The second series has a gap, so its area stays empty.
      expect(all('.chart-image .chart-mark[data-kind="area"]')).toHaveLength(1)
      expect(all('.chart-legend-item')).toHaveLength(2)
      expect(all('tbody tr').map(row => [...row.children].map(({ textContent }) => textContent))[2]).toEqual(['Delivery', '90', 'No data'])

      await focus()
      expect(cursor().max).toBe('3')
      await press('End')
      expect(find('[data-chart-action="zoom-in"]')).toBeNull()
      await update({ ...supplierRadar, hideArea: true, max: 200 })
      expect(all('.chart-image .chart-mark[data-kind="area"]')).toHaveLength(0)
      expect(all('.chart-axis').map(({ textContent }) => textContent)).toContain('200')
    })

    it('renders SankeyChart, follows the flows with the keyboard, and lists the flow that leads back', async () => {
      const downloads = recordDownloads()
      const { find, all, cursor, focus, press, act, settle, update } = await setup(applicantsSankey)
      expect(find('figure.chart')!.dataset.type).toBe('sankey')
      expect(all('.chart-image .chart-mark[data-kind="flow"]')).toHaveLength(3)
      expect(all('.chart-image .chart-mark[data-kind="node"]')).toHaveLength(4)
      expect(find('.chart-legend')!.textContent).toContain('1 flow leads back and is not drawn')
      expect(find('tbody tr:last-child')!.textContent).toContain('Leads back, not drawn')

      await focus()
      expect(find('.chart-tooltip-title')!.textContent).toBe('Website')
      await press('ArrowRight')
      expect(cursor().getAttribute('aria-valuetext')).toContain('From Website to Applied')
      await press('ArrowRight')
      expect(find('.chart-tooltip-title')!.textContent).toBe('Applied')

      const flows = () => all('.chart-image .chart-mark[data-kind="flow"]').map(flow => flow.getAttribute('d')).join()
      const before = flows()
      await act('zoom-in')
      expect(flows()).not.toBe(before)
      await act('export-csv')
      await settle()
      expect(await downloads[0]!.blob.text()).toContain('Website,Applied,400')

      await update({ ...applicantsSankey, nodes: [{ id: 'Applied', label: 'Applications' }] })
      expect(find('table.chart-table')!.textContent).toContain('Applications')
    })

    it('renders CandlestickChart with a shape for every direction and zooms along the periods', async () => {
      const { find, all, cursor, focus, press, act, update } = await setup(sharePrice)
      expect(find('figure.chart')!.dataset.type).toBe('candlestick')
      const colorOf = (kind: string) => find(`.chart-image .chart-mark[data-kind="${kind}"]`)!.getAttribute('data-color')
      expect([colorOf('rise'), colorOf('fall')]).toEqual(['3', '8'])
      expect(all('tbody tr')).toHaveLength(4)
      await focus()
      expect(cursor().getAttribute('aria-valuetext')).toContain('Mon: Rising, Open 20, High 26, Low 18, Close 24')
      await press('ArrowRight')
      const values = () => all('.chart-axis').filter(label => label.getAttribute('text-anchor') === 'end').map(({ textContent }) => textContent)
      const before = values()
      await act('zoom-in')
      expect(values()).toEqual(before)
      await update({ ...sharePrice, risingColor: 2, fallingColor: 5 })
      expect([colorOf('rise'), colorOf('fall')]).toEqual(['2', '5'])
    })

    it('renders SunburstChart with textured rings and moves between the levels', async () => {
      const { find, all, cursor, focus, press, update } = await setup(spendingSunburst)
      expect(find('figure.chart')!.dataset.type).toBe('sunburst')
      expect(all('.chart-image .chart-mark[data-kind="slice"]')).toHaveLength(4)
      expect(all('pattern').length).toBeGreaterThanOrEqual(1)
      expect(find('.chart-center-value')!.textContent).toBe('100')
      expect(all('tbody th').map(({ textContent }) => textContent)).toEqual(['Teaching', 'Teaching / Salaries', 'Teaching / Books', 'Campus'])

      await focus()
      expect(find('.chart-tooltip-title, .chart-center-label')).not.toBeNull()
      expect(cursor().getAttribute('aria-valuetext')).toContain('Teaching')
      await press('ArrowDown')
      expect(cursor().getAttribute('aria-valuetext')).toContain('Salaries')
      await press('ArrowRight')
      expect(cursor().getAttribute('aria-valuetext')).toContain('Books')
      await press('ArrowUp')
      expect(cursor().getAttribute('aria-valuetext')).toContain('Teaching')

      await update({ ...spendingSunburst, maxDepth: 1, hideTotal: true })
      expect(all('.chart-image .chart-mark[data-kind="slice"]')).toHaveLength(2)
      expect(all('tbody tr')).toHaveLength(4)
      expect(find('.chart-center')).toBeNull()
    })

    it.each([
      { ...supplierRadar, categories: [], series: [] },
      { ...applicantsSankey, links: [] },
      { ...sharePrice, items: [] },
      { ...spendingSunburst, items: [] },
    ])('says that an empty $kind has no data', async props => {
      const { find, all, cursor } = await setup(props)
      expect(find('.chart-empty')!.textContent).toBe('No data to display')
      expect(all('.chart-data')).toEqual([])
      expect(cursor().getAttribute('tabindex')).toBe('-1')
    })

    it.each([
      { ...supplierRadar, ukrainian: 'Пелюсткова діаграма', german: 'Netzdiagramm' },
      { ...applicantsSankey, ukrainian: 'Діаграма Санкі', german: 'Sankey-Diagramm' },
      { ...sharePrice, ukrainian: 'Свічковий графік', german: 'Kerzendiagramm' },
      { ...spendingSunburst, ukrainian: 'Багаторівнева кільцева діаграма', german: 'Sunburst-Diagramm' },
    ])('says a $kind in the language of the page and follows a change', async ({ ukrainian, german, ...props }) => {
      const { find, update } = await setup({ ...props, language: { locale: 'uk', locales: [uk, de] } })
      const name = () => find('svg.chart-image')!.getAttribute('aria-label')
      expect(name()).toContain(ukrainian)
      await update({ ...props, language: { locale: 'de', locales: [uk, de] } })
      expect(name()).toContain(german)
    })

    it('renders the gauge once for assistive technology', async () => {
      const { find, cursor, update, all } = await setup(cpuGauge)
      const image = () => find('svg.chart-image')!
      // The meter says the value already.
      expect(image().getAttribute('aria-hidden')).toBe('true')
      expect(image().hasAttribute('role')).toBe(false)
      expect(image().hasAttribute('aria-label')).toBe(false)
      expect(cursor().hasAttribute('tabindex')).toBe(false)

      const { zones, ...plain } = cpuGauge as typeof cpuGauge & { zones: unknown }
      await update(plain as ChartShapeTestProps)
      // Without zones there is nothing to explore, so there is no Tab stop either.
      expect(cursor().getAttribute('tabindex')).toBe('-1')
      expect(cursor().getAttribute('aria-hidden')).toBe('true')
      expect(all('.chart-toolbar')).toEqual([])

      await update({ ...plain, value: null } as ChartShapeTestProps)
      expect(find('meter')).toBeNull()
      expect(image().getAttribute('role')).toBe('img')
      expect(image().getAttribute('aria-label')).toContain('no value')
    })

    it('groups the controls and keeps the focus on a button that has nothing left to do', async () => {
      const { find, button, act } = await setup(studyScatter)
      const group = find('.chart-toolbar')!
      expect(group.getAttribute('role')).toBe('group')
      expect(group.getAttribute('aria-label')).toBe('Study hours vs score. Chart controls')
      expect(button('zoom-out')!.getAttribute('aria-disabled')).toBe('true')
      expect(button('zoom-in')!.getAttribute('aria-label')).toBe('Zoom in')

      await act('zoom-in')
      expect(button('zoom-out')!.hasAttribute('aria-disabled')).toBe(false)
      for (const action of ['pan-left', 'pan-right', 'pan-up', 'pan-down']) expect(button(action), action).not.toBeNull()

      for (const action of ['zoom-out', 'zoom-reset']) {
        if (action === 'zoom-reset') await act('zoom-in')
        const control = button(action)!
        control.focus()
        await act(action)
        expect(control.getAttribute('aria-disabled')).toBe('true')
        expect(control.disabled).toBe(false)
        expect(document.activeElement).toBe(control)
      }
      expect(button('pan-left')).toBeNull()
    })

    it('lets the page scroll and zooms with Ctrl and the wheel', async () => {
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 0, 640, 300))
      const { find, view, update } = await setup(studyScatter)
      const wheel = async (init: WheelEventInit) => {
        const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: 320, clientY: 150, deltaY: -60, ...init })
        find('.chart-plot')!.dispatchEvent(event)
        await view.flush()
        return event.defaultPrevented
      }
      expect(await wheel({})).toBe(false)
      expect(find('.chart-badge')).toBeNull()
      expect(await wheel({ ctrlKey: true })).toBe(true)
      expect(find('.chart-badge')).not.toBeNull()
      expect(find('.chart-live-status')!.textContent).toBe('')

      await update({ ...studyScatter, zoomable: false } as ChartShapeTestProps)
      expect(find('.chart-badge')).toBeNull()
      expect(find('figure.chart')!.hasAttribute('data-zoomable')).toBe(false)
      expect(await wheel({ ctrlKey: true })).toBe(false)
    })

    it('keeps the point that is being read in view while zooming and moving', async () => {
      const { find, cursor, focus, press, move, act } = await setup(applicationsChart)
      await focus()
      await move(6)
      const reading = cursor().getAttribute('aria-valuetext')
      expect(reading).toContain('Jul')
      expect(await press('+')).toBe(true)
      expect(await press('+')).toBe(true)
      expect(cursor().getAttribute('aria-valuetext')).toBe(reading)
      expect(find('.chart-tooltip')).not.toBeNull()

      // The keyboard goes past the edge of the visible part, and the chart follows.
      await move(0)
      expect(cursor().getAttribute('aria-valuetext')).toContain('Jan')
      expect(find('.chart-tooltip')).not.toBeNull()
      const axis = () => [...find('svg.chart-image')!.querySelectorAll('.chart-axis')].map(label => label.textContent)
      expect(axis()).toContain('Jan')
      expect(axis()).not.toContain('Aug')

      await act('zoom-reset')
      expect(axis()).toEqual(expect.arrayContaining(['Jan', 'Aug']))
    })

    it('writes raw numbers to CSV and shows a failed export', async () => {
      const downloads = recordDownloads()
      const onExport = vi.fn()
      const { act, settle, status } = await setup({ ...applicationsChart, locale: 'uk', exportFilename: 'набір.csv', onExport })
      await act('export-csv')
      await settle()
      expect(downloads[0]!.name).toBe('набір.csv')
      const lines = (await downloads[0]!.blob.text()).split('\r\n')
      expect(lines[0]).toContain('Category;Day;Evening')
      expect(lines.slice(1, 4)).toEqual(['Jan;1200;300', 'Feb;1350,5;280', 'Mar;1100;'])
      expect(status().hasAttribute('data-failed')).toBe(false)

      vi.stubGlobal('URL', {})
      await act('export-csv')
      await settle()
      expect(status().textContent).toBe('The chart could not be saved. Try again.')
      expect(status().hasAttribute('data-failed')).toBe(true)
      expect(onExport).toHaveBeenCalledTimes(1)
    })

    it.each(['line', 'bar', 'area', 'combo', 'donut'] as const)('zooms and exports a %s chart', async type => {
      const downloads = recordDownloads()
      const items = [{ label: 'Day', value: 3 }, { label: 'Evening', value: 1 }]
      const { find, all, button, act, settle } = await setup({ ...applicationsChart, type, ...(type === 'donut' && { items }) })
      expect(find('figure.chart')!.dataset.type).toBe(type)
      const marks = () => all('.chart-image .chart-mark').map(mark => mark.getAttribute('d')).join()
      expect(marks()).not.toBe('')
      if (type === 'donut') {
        expect(button('zoom-in')).toBeNull()
        expect(find('.chart-center-value')!.textContent).toBe('4')
      } else {
        const before = marks()
        const rows = all('tbody tr').length
        await act('zoom-in')
        await act('zoom-in')
        expect(marks()).not.toBe(before)
        expect(all('tbody tr')).toHaveLength(rows)
      }
      await act('export-csv')
      await settle()
      expect(await downloads[0]!.blob.text()).toContain(type === 'donut' ? 'Day,3,0.75' : 'Feb,1350.5,280')
    })

    it('changes the type of an interactive chart in place', async () => {
      const { find, all, update, act } = await setup({
        ...applicationsChart, type: 'combo',
        series: [{ name: 'Day', values: [1, 2, 3] }, { name: 'Rate', values: [9, 8, 7], type: 'line', axis: 'secondary' }],
        secondaryAxisLabel: 'Percent',
      })
      expect(all('.chart-axis[data-role="title"]').map(({ textContent }) => textContent)).toContain('Percent')
      await act('zoom-in')
      await update({ ...applicationsChart, type: 'donut', items: [{ label: 'Day', value: 3 }] })
      expect(find('figure.chart')!.dataset.type).toBe('donut')
      expect(find('.chart-badge')).toBeNull()
      await update({ ...applicationsChart, type: 'bar', layout: 'percent' })
      expect(all('.chart-image .chart-mark[data-kind="bar"]')).toHaveLength(2)
    })

    it('freezes a paused live chart, continues with the latest data, and cleans up', async () => {
      const pausedCalls: boolean[] = []
      const onPausedChange = (paused: boolean) => pausedCalls.push(paused)
      const { view, find, act, button, update, status } = await setup({ ...latencyLive, onPausedChange })
      expect(find('figure.chart')!.dataset.type).toBe('live')
      const pause = button('toggle-pause')!
      expect(pause.textContent).toBe('Pause live updates')
      pause.focus()
      await act('toggle-pause')
      expect(button('toggle-pause')).toBe(pause)
      expect(document.activeElement).toBe(pause)
      expect(pause.textContent).toBe('Resume live updates')
      expect(status().textContent).toBe('Live updates paused')
      expect(pausedCalls).toEqual([true])

      await update({ ...nextLatency, pendingCount: 1, onPausedChange })
      expect(find('table.chart-table')!.textContent).not.toContain('10:04')
      expect(find('.chart-badge')!.textContent).toBe('Live updates paused, 1 buffered')

      await act('toggle-pause')
      expect(find('table.chart-table')!.textContent).toContain('10:04')
      expect(find('.chart-badge')).toBeNull()
      expect(pausedCalls).toEqual([true, false])

      expect(observers.size).toBe(1)
      views.splice(0)
      await view.destroy()
      expect(observers.size).toBe(0)
    })

    if (options.controlledPause !== false) it('leaves a controlled pause to its owner', async () => {
      const onPausedChange = vi.fn()
      const { find, act, button, update } = await setup({ ...latencyLive, paused: false, onPausedChange })
      await act('toggle-pause')
      expect(onPausedChange.mock.calls).toEqual([[true]])
      expect(button('toggle-pause')!.textContent).toBe('Pause live updates')
      await update({ ...nextLatency, paused: false, onPausedChange })
      expect(find('table.chart-table')!.textContent).toContain('10:04')

      await update({ ...nextLatency, paused: true, onPausedChange })
      expect(button('toggle-pause')!.textContent).toBe('Resume live updates')
      await update({ ...latencyLive, paused: true, onPausedChange })
      expect(find('table.chart-table')!.textContent).toContain('10:04')
      await act('toggle-pause')
      expect(onPausedChange.mock.calls).toEqual([[true], [false]])
    })

    it('keeps the value axis and the sample that is being read while live data arrives', async () => {
      const { find, all, cursor, focus, move, update, status } = await setup(latencyLive)
      const axis = () => all('.chart-axis').filter(label => label.getAttribute('text-anchor') === 'end').map(({ textContent }) => textContent)
      const before = axis()
      await focus()
      await move(2)
      const reading = cursor().getAttribute('aria-valuetext')
      expect(reading).toContain('10:02')
      await update(nextLatency)
      expect(axis()).toEqual(before)
      expect(cursor().getAttribute('aria-valuetext')).toBe(reading)
      expect(cursor().value).toBe('1')
      expect(find('.chart-tooltip-title')!.textContent).toBe('10:02')
      // New data arrives every second, so it must not speak.
      expect(status().textContent).toBe('')
    })
  })
}

/** Catch downloads in jsdom, which has neither object URLs nor navigation. */
function recordDownloads() {
  const downloads: { name: string; blob: Blob }[] = []
  let last: Blob
  vi.stubGlobal('URL', { ...URL, createObjectURL: (blob: Blob) => { last = blob; return 'blob:test' }, revokeObjectURL: vi.fn() })
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    downloads.push({ name: this.download, blob: last })
  })
  return downloads
}
