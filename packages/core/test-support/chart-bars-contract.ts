import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  AreaChartOptions,
  BarChartOptions,
  ComboChartOptions,
  LineChartOptions,
  SmallMultiplesOptions,
} from '../src/chart.js'

export type ChartBarsTestProps =
  | ({ kind: 'bar' } & BarChartOptions)
  | ({ kind: 'area' } & AreaChartOptions)
  | ({ kind: 'combo' } & ComboChartOptions)
  | ({ kind: 'line' } & LineChartOptions)
  | ({ kind: 'multiples' } & SmallMultiplesOptions)

export interface ChartBarsTestView {
  container: HTMLElement
  update: (props: ChartBarsTestProps) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

export const stackedBarsProps: ChartBarsTestProps = {
  kind: 'bar',
  label: 'Quarterly mix',
  layout: 'stacked',
  categories: ['Q1', 'Q2', 'Q3'],
  series: [
    { name: 'Online', values: [40, 60, null] },
    { name: 'Store', values: [20, -10, 50] },
  ],
}

export const percentBarsProps: ChartBarsTestProps = {
  kind: 'bar',
  label: 'Channel share',
  layout: 'percent',
  categories: ['Q1', 'Q2'],
  series: [
    { name: 'Online', values: [60, 75] },
    { name: 'Store', values: [40, -10] },
  ],
}

export const areaChartProps: ChartBarsTestProps = {
  kind: 'area',
  label: 'Active users',
  stacked: true,
  categories: ['Mon', 'Tue', 'Wed'],
  series: [
    { name: 'Web', values: [100, 140, 160] },
    { name: 'Mobile', values: [50, 60, 90] },
  ],
}

export const comboChartProps: ChartBarsTestProps = {
  kind: 'combo',
  label: 'Orders and conversion',
  categories: ['Jan', 'Feb', 'Mar'],
  primaryAxisLabel: 'Orders',
  secondaryAxisLabel: 'Conversion',
  formatSecondaryValue: v => `${v}%`,
  series: [
    { name: 'Orders', type: 'bar', values: [200, 260, 240] },
    { name: 'Conversion', type: 'line', axis: 'secondary', values: [3.2, 4.0, 3.8] },
  ],
}

export const annotatedLineProps: ChartBarsTestProps = {
  kind: 'line',
  label: 'Response time',
  categories: ['Mon', 'Tue', 'Wed'],
  series: [{ name: 'Latency', values: [120, 165, 210] }],
  targets: [{ label: 'SLA limit', value: 200 }],
  ranges: [{ label: 'Healthy zone', from: 100, to: 170 }],
  comparison: {
    label: 'Last week',
    categories: ['Prev Mon', 'Prev Tue', 'Prev Wed'],
    series: [{ name: 'Latency', values: [100, 165, 250] }],
  },
}

export const smallMultiplesProps: ChartBarsTestProps = {
  kind: 'multiples',
  label: 'Regional revenue',
  type: 'bar',
  categories: ['Q1', 'Q2'],
  panels: [
    { key: 'kyiv', label: 'Kyiv', series: [{ name: 'Online', values: [300, 360] }, { name: 'Store', values: [120, 140] }] },
    { key: 'lviv', label: 'Lviv', series: [{ name: 'Online', values: [50, 70] }, { name: 'Store', values: [20, 30] }] },
  ],
}

/** Shared contract covering items 568, 569, 570, 571, 577, and 581 across all seven adapters. */
export function chartBarsContract(
  adapter: string,
  mount: (props: ChartBarsTestProps, host: HTMLElement) => ChartBarsTestView | Promise<ChartBarsTestView>,
) {
  describe(`${adapter} extended charts (bars, area, combo, annotations, multiples, comparison)`, () => {
    const views: ChartBarsTestView[] = []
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
      vi.unstubAllGlobals()
    })

    const setup = async (props: ChartBarsTestProps) => {
      const host = document.createElement('div')
      document.body.append(host)
      const view = await mount(props, host)
      views.push(view)
      await view.flush()
      const find = <T extends Element = HTMLElement>(selector: string) => view.container.querySelector<T>(selector)
      const all = <T extends Element = HTMLElement>(selector: string) => [...view.container.querySelectorAll<T>(selector)]
      const cursor = (root: ParentNode = view.container) => root.querySelector<HTMLInputElement>('.chart-cursor')!
      return {
        view, find, all, cursor,
        focus: async (root?: ParentNode) => { cursor(root).focus(); await view.flush() },
        move: async (index: number, root?: ParentNode) => {
          const input = cursor(root)
          input.value = String(index)
          input.dispatchEvent(new Event('input', { bubbles: true }))
          await view.flush()
        },
        tooltip: (root: ParentNode = view.container) =>
          root.querySelector('.chart-tooltip')?.textContent?.replace(/\s+/g, ' ').trim(),
      }
    }

    it('568: renders stacked and 100%-stacked bars with total/share readout and table', async () => {
      const { view, all, cursor, focus, move, tooltip } = await setup(stackedBarsProps)
      expect(all('.chart-image .chart-mark[data-kind="bar"]').length).toBeGreaterThanOrEqual(2)
      expect(all('.chart-image .chart-mark[data-kind="texture"]').length).toBeGreaterThanOrEqual(1)
      await focus()
      await move(1)
      expect(cursor().getAttribute('aria-valuetext')).toBe('Q2: Online 60, Store -10, Total 50')
      expect(tooltip()).toMatch(/Q2.*60.*-10.*50/)
      expect(all('thead th').map(th => th.textContent!.trim())).toEqual(['Category', 'Online', 'Store', 'Total'])

      await view.update(percentBarsProps)
      await view.flush()
      await move(0)
      expect(cursor().getAttribute('aria-valuetext')).toBe('Q1: Online 60 (60%), Store 40 (40%)')
      await move(1)
      expect(cursor().getAttribute('aria-valuetext')).toBe('Q2: Online 75 (100%), Store -10')
    })

    it('569: renders stacked area chart with fills, textures, lines, markers, and keyboard readout', async () => {
      const { find, all, cursor, focus, move } = await setup(areaChartProps)
      expect(find('figure.chart')!.getAttribute('data-type')).toBe('area')
      expect(all('.chart-image .chart-mark[data-kind="area"]')).toHaveLength(2)
      expect(all('.chart-image .chart-mark[data-kind="line"]')).toHaveLength(2)
      expect(all('.chart-image .chart-mark[data-kind="texture"]')).toHaveLength(1)
      await focus()
      await move(2)
      expect(cursor().getAttribute('aria-valuetext')).toBe('Wed: Web 160, Mobile 90, Total 250')
      expect(all('.chart-table tbody tr')).toHaveLength(3)
    })

    it('570: renders combo chart with clearly labelled dual axes and separate formatters', async () => {
      const { find, all, cursor, focus, move } = await setup(comboChartProps)
      expect(find('figure.chart')!.getAttribute('data-type')).toBe('combo')
      expect(all('.chart-image .chart-mark[data-kind="bar"]')).toHaveLength(1)
      expect(all('.chart-image .chart-mark[data-kind="line"]')).toHaveLength(1)
      const titles = all('.chart-axis[data-role="title"]').map(el => el.textContent!.trim())
      expect(titles).toEqual(['Orders', 'Conversion'])
      const rightTickTexts = all('.chart-axis[text-anchor="start"]:not([data-role="title"])').map(el => el.textContent!.trim())
      expect(rightTickTexts.some(text => text.endsWith('%'))).toBe(true)
      await focus()
      await move(1)
      expect(cursor().getAttribute('aria-valuetext')).toContain('260')
      expect(cursor().getAttribute('aria-valuetext')).toContain('4%')
    })

    it('571 & 581: names targets, marked ranges, and period comparison differences in legend, readout, and table', async () => {
      const { all, cursor, focus, move, tooltip } = await setup(annotatedLineProps)
      expect(all('.chart-image .chart-mark[data-kind="target"]')).toHaveLength(1)
      expect(all('.chart-image .chart-mark[data-kind="range"]')).toHaveLength(1)
      expect(all('.chart-image .chart-mark[data-kind="comparison-line"]')).toHaveLength(1)

      const legendText = all('.chart-legend-item').map(el => el.textContent!.replace(/\s+/g, ' ').trim())
      expect(legendText).toEqual(['Latency', 'Last week', 'Healthy zone 100–170', 'SLA limit 200'])

      await focus()
      await move(0)
      const spoken = cursor().getAttribute('aria-valuetext')!
      expect(spoken).toContain('Mon vs Prev Mon')
      expect(spoken).toContain('Last week 100')
      expect(spoken).toContain('Change +20 (+20%)')
      expect(spoken).toContain('Healthy zone 100–170')
      expect(spoken).toContain('SLA limit 200')
      expect(tooltip()).toContain('+20 (+20%)')
      expect(tooltip()).toContain('SLA limit')

      const headers = all('thead th').map(el => el.textContent!.trim())
      expect(headers).toEqual(['Category', 'Latency', 'Last week', 'Change', 'Healthy zone', 'SLA limit'])
    })

    it('577: renders small multiples with one shared scale, unique ids, independent exploration, and clean unmount', async () => {
      const { view, find, all, focus, move, cursor } = await setup(smallMultiplesProps)
      expect(find('.chart-multiples')).not.toBeNull()
      const figures = all('figure.chart')
      expect(figures).toHaveLength(2)

      // Both panels have identical y-axis ticks
      const ticksOf = (fig: Element) => [...fig.querySelectorAll('.chart-axis[text-anchor="end"]')].map(el => el.textContent!.trim())
      expect(ticksOf(figures[0]!)).toEqual(ticksOf(figures[1]!))

      // Shared legend rendered once at group level, not repeated inside panels
      expect(all('.chart-multiples > .chart-legend .chart-legend-item')).toHaveLength(2)
      expect(figures[0]!.querySelector('.chart-legend')).toBeNull()
      expect(figures[1]!.querySelector('.chart-legend')).toBeNull()

      // Unique IDs across the whole group
      const ids = all('[id]').map(el => el.id)
      expect(new Set(ids).size).toBe(ids.length)

      // Keyboard exploration works independently in the second panel
      await focus(figures[1]!)
      await move(1, figures[1]!)
      expect(cursor(figures[1]!).getAttribute('aria-valuetext')).toBe('Q2: Online 70, Store 30')

      // Cleanup releases ResizeObservers for every panel
      expect(observers.size).toBe(2)
      views.splice(0)
      await view.destroy()
      expect(observers.size).toBe(0)
    })
  })
}
