import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CalendarHeatmapOptions, HeatmapOptions } from '../src/heatmap.js'
import type { SparklineOptions } from '../src/sparkline.js'

export type SmallChartTestProps =
  | ({ kind: 'sparkline' } & SparklineOptions)
  | ({ kind: 'heatmap' } & HeatmapOptions)
  | ({ kind: 'calendar-heatmap' } & CalendarHeatmapOptions)

export interface SmallChartTestView {
  container: HTMLElement
  /** Replace the options. The kind never changes. */
  update: (props: SmallChartTestProps) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

export const visits: SmallChartTestProps = { kind: 'sparkline', label: 'Visits', values: [2, null, 4, 8], color: 3 }
export const timetable: SmallChartTestProps = {
  kind: 'heatmap',
  label: 'Timetable load',
  rows: ['Mon', 'Tue'],
  columns: ['08:30', '10:20', '12:10'],
  values: [[0, 12, 40], [3, null, 25]],
}
export const attendance: SmallChartTestProps = {
  kind: 'calendar-heatmap',
  label: 'Attendance',
  start: '2026-01-26',
  end: '2026-03-08',
  firstDayOfWeek: 'mon',
  items: [{ date: '2026-01-26', value: 5 }, { date: '2026-02-28', value: 0 }],
}

/** Every adapter renders the same markup and reads cells the same way. */
export function smallChartContract(
  adapter: string,
  mount: (props: SmallChartTestProps, host: HTMLElement) => SmallChartTestView | Promise<SmallChartTestView>,
) {
  describe(`${adapter} sparkline and heatmaps`, () => {
    const views: SmallChartTestView[] = []

    beforeEach(() => {
      vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
    })
    afterEach(async () => {
      for (const view of views.splice(0)) await view.destroy()
      document.body.replaceChildren()
      vi.unstubAllGlobals()
    })

    const setup = async (props: SmallChartTestProps) => {
      const host = document.createElement('div')
      document.body.append(host)
      const view = await mount(props, host)
      views.push(view)
      await view.flush()
      const find = <T extends Element = HTMLElement>(selector: string) => view.container.querySelector<T>(selector)
      const all = <T extends Element = HTMLElement>(selector: string) => [...view.container.querySelectorAll<T>(selector)]
      const cursor = () => find<HTMLInputElement>('.chart-cursor')!
      return {
        view, find, all, cursor,
        kinds: () => all('.chart-image .chart-mark, .sparkline-image .chart-mark').map(({ dataset }) => dataset.kind),
        update: async (next: SmallChartTestProps) => { await view.update(next); await view.flush() },
        press: async (key: string, init: KeyboardEventInit = {}) => {
          const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
          cursor().dispatchEvent(event)
          await view.flush()
          return event.defaultPrevented
        },
      }
    }

    it('draws a sparkline as one named image without a Tab stop', async () => {
      const { find, all, kinds, update } = await setup(visits)
      const image = find<SVGSVGElement>('.sparkline > svg.sparkline-image')!
      expect(image.namespaceURI).toBe('http://www.w3.org/2000/svg')
      expect(image.getAttribute('role')).toBe('img')
      expect(image.getAttribute('aria-label')).toBe('Visits. Trend of 4 values from 2 to 8, first 2, last 8, 1 value without data')
      expect([image.getAttribute('viewBox'), image.getAttribute('preserveAspectRatio')]).toEqual(['0 0 100 24', 'none'])
      expect(kinds()).toEqual(['line', 'dot'])
      expect(find('.chart-mark')!.dataset.color).toBe('3')
      expect(all('input, details, [tabindex]')).toEqual([])

      await update({ ...visits, variant: 'bar', values: [0, 5] } as SmallChartTestProps)
      expect(kinds()).toEqual(['zero', 'bar'])
      await update({ ...visits, values: [] } as SmallChartTestProps)
      expect(find('.sparkline-empty')!.textContent!.trim()).toBe('No data')
      expect(find('svg')!.getAttribute('aria-label')).toBe('Visits. No data to display')
    })

    it('adds a data table to a sparkline on request', async () => {
      const { all, find } = await setup({ ...visits, dataTable: true, categories: ['Mon', 'Tue', 'Wed', 'Thu'] } as SmallChartTestProps)
      expect(find('summary')!.textContent!.trim()).toBe('Data table')
      expect(all('tr').map(row => [...row.children].map(cell => cell.textContent!.trim()))).toEqual([
        ['Category', 'Value'], ['Mon', '2'], ['Tue', 'No data'], ['Wed', '4'], ['Thu', '8'],
      ])
    })

    it('shows missing, zero, and stepped cells with a legend and a table', async () => {
      const { find, all, kinds } = await setup(timetable)
      expect(find('figure.chart')!.dataset.type).toBe('heatmap')
      expect(find('.chart-image')!.getAttribute('aria-label'))
        .toBe('Timetable load. Heatmap with 2 rows and 3 columns, values from 0 to 40, 1 cell without data')
      expect(kinds()).toEqual(['zero', 'cell', 'cell', 'cell', 'cell', 'missing'])
      expect(all('.chart-image .chart-mark[data-kind="cell"]').map(({ dataset }) => dataset.level)).toEqual(['1', '3', '4', '6'])
      expect(all('.chart-legend-item').map(item => [
        item.textContent!.trim(), item.querySelector<HTMLElement>('.chart-mark')!.dataset.kind,
      ])).toEqual([['0', 'zero'], ['1–10', 'cell'], ['11–20', 'cell'], ['21–30', 'cell'], ['31–40', 'cell'], ['No data', 'missing']])
      expect(all('tbody tr').map(row => [...row.children].map(cell => cell.textContent!.trim())))
        .toEqual([['Mon', '0', '12', '40'], ['Tue', '3', 'No data', '25']])
    })

    it('reads heatmap cells in two dimensions from one Tab stop', async () => {
      const { find, all, cursor, press, view } = await setup(timetable)
      expect(all('[tabindex="0"], input')).toHaveLength(2) // The range input and the scrollable table inside the closed disclosure.
      cursor().focus()
      await view.flush()
      expect(cursor().getAttribute('aria-valuetext')).toBe('Mon, 08:30: 0')
      expect(await press('ArrowRight')).toBe(true)
      expect(await press('ArrowDown')).toBe(true)
      expect(cursor().getAttribute('aria-valuetext')).toBe('Tue, 10:20: No data')
      expect(cursor().value).toBe('4')
      expect(find('.chart-tooltip')!.textContent!.replace(/\s+/g, ' ')).toMatch(/Tue, 10:20.*No data/)
      expect(find('.chart-image .chart-mark[data-kind="outline"]')).not.toBeNull()

      await press('ArrowDown')
      expect(cursor().value).toBe('4')
      await press('End')
      expect(cursor().getAttribute('aria-valuetext')).toBe('Tue, 12:10: 25')
      await press('Home', { ctrlKey: true })
      expect(cursor().value).toBe('0')
      // Browser and screen reader shortcuts stay free.
      expect(await press('ArrowRight', { altKey: true })).toBe(false)
      expect(await press('Tab')).toBe(false)
      expect(cursor().value).toBe('0')
    })

    it('reads calendar days by day, week, and month', async () => {
      const { find, all, cursor, press } = await setup(attendance)
      expect(find('figure.chart')!.dataset.type).toBe('calendar')
      expect(cursor().max).toBe('41')
      expect(cursor().getAttribute('aria-valuetext')).toBe('Monday, January 26, 2026: 5')
      await press('ArrowDown')
      expect(cursor().getAttribute('aria-valuetext')).toBe('Tuesday, January 27, 2026: No data')
      await press('ArrowRight')
      expect(cursor().getAttribute('aria-valuetext')).toBe('Tuesday, February 3, 2026: No data')
      await press('PageDown')
      expect(cursor().getAttribute('aria-valuetext')).toBe('Tuesday, March 3, 2026: No data')
      expect(all('tbody tr')).toHaveLength(42)
      expect(find('tbody tr')!.textContent!.replace(/\s+/g, '')).toBe('Monday,January26,20265')
    })

    it('keeps the explored cell in range and localizes built-in text', async () => {
      const { find, cursor, press, update } = await setup(timetable)
      await press('End', { ctrlKey: true })
      expect(cursor().value).toBe('5')
      await update({
        kind: 'heatmap', label: 'Навантаження', rows: ['Пн'], columns: ['08:30', '10:20'], values: [[1500.5, null]], locale: 'uk',
        labels: { missing: 'Немає даних', dataTable: 'Таблиця даних' },
      })
      expect([cursor().max, cursor().value]).toEqual(['1', '1'])
      expect(cursor().getAttribute('aria-valuetext')).toBe('Пн, 10:20: Немає даних')
      await press('ArrowLeft')
      expect(cursor().getAttribute('aria-valuetext')).toBe('Пн, 08:30: 1\u00a0500,5')
      expect(find('summary')!.textContent!.trim()).toBe('Таблиця даних')
    })
  })
}
