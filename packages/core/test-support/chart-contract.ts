import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BarChartOptions, DonutChartOptions, LineChartOptions } from '../src/chart.js'

export type ChartTestProps =
  | ({ kind: 'line' } & LineChartOptions)
  | ({ kind: 'bar' } & BarChartOptions)
  | ({ kind: 'donut' } & DonutChartOptions)

export interface ChartTestView {
  container: HTMLElement
  /** Replace the options. The kind never changes. */
  update: (props: ChartTestProps) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

export const quarterlySales: ChartTestProps = {
  kind: 'line',
  label: 'Quarterly sales',
  description: 'Thousands of hryvnias',
  categories: ['Q1', 'Q2', 'Q3'],
  series: [{ name: 'Online', values: [10, 20, 30] }, { name: 'Store', values: [5, -15, null] }],
}
const budget: ChartTestProps = {
  kind: 'donut',
  label: 'Budget',
  items: [{ label: 'Rent', value: 60 }, { label: 'Food', value: 40 }, { label: 'Refund', value: -10 }],
}

export const quarterlyBars = { ...quarterlySales, kind: 'bar' } as ChartTestProps

/** For two charts in one application: textures and labels must not resolve to the other chart. */
export function expectUniqueIds(container: ParentNode, charts = 2) {
  expect(container.querySelectorAll('figure.chart')).toHaveLength(charts)
  const ids = [...container.querySelectorAll('[id]')].map(({ id }) => id)
  expect(ids.length).toBeGreaterThanOrEqual(charts)
  expect(new Set(ids).size).toBe(ids.length)
}

/** Every adapter renders the same markup and explores values the same way. */
export function chartContract(adapter: string, mount: (props: ChartTestProps, host: HTMLElement) => ChartTestView | Promise<ChartTestView>) {
  describe(`${adapter} charts`, () => {
    const views: ChartTestView[] = []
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

    const setup = async (props: ChartTestProps, parent: HTMLElement = document.body) => {
      const host = document.createElement('div')
      parent.append(host)
      const view = await mount(props, host)
      views.push(view)
      await view.flush()
      const find = <T extends Element = HTMLElement>(selector: string) => view.container.querySelector<T>(selector)
      const all = <T extends Element = HTMLElement>(selector: string) => [...view.container.querySelectorAll<T>(selector)]
      const cursor = () => find<HTMLInputElement>('.chart-cursor')!
      return {
        view, find, all, cursor,
        tooltip: () => find('.chart-tooltip')?.textContent?.replace(/\s+/g, ' ').trim(),
        send: async (target: EventTarget, event: Event) => { target.dispatchEvent(event); await view.flush() },
        focus: async () => { cursor().focus(); await view.flush() },
        move: async (index: number) => {
          cursor().value = String(index)
          cursor().dispatchEvent(new Event('input', { bubbles: true }))
          await view.flush()
        },
        point: async (type: string, x: number, y: number, pointerType = 'mouse') => {
          const image = find<SVGSVGElement>('.chart-image')!
          const [, , width, height] = image.getAttribute('viewBox')!.split(' ').map(Number)
          // Twice the drawing's size, so coordinates have to be scaled back.
          image.getBoundingClientRect = () => new DOMRect(50, 20, width! * 2, height! * 2)
          const event = new MouseEvent(type, { bubbles: type !== 'pointerleave', clientX: 50 + x * 2, clientY: 20 + y * 2 })
          Object.defineProperty(event, 'pointerType', { value: pointerType })
          ;(type === 'pointerleave' ? find('.chart-plot')! : image).dispatchEvent(event)
          await view.flush()
        },
      }
    }

    it('names the figure and drawing and offers every value in a native table', async () => {
      const { find, all } = await setup(quarterlySales)
      const figure = find('figure.chart')!
      const byId = (name: string) => document.getElementById(figure.getAttribute(name)!)?.textContent?.trim()
      expect(byId('aria-labelledby')).toBe('Quarterly sales')
      expect(byId('aria-describedby')).toBe('Thousands of hryvnias')
      const image = find<SVGSVGElement>('svg.chart-image')!
      expect(image.namespaceURI).toBe('http://www.w3.org/2000/svg')
      expect(image.getAttribute('role')).toBe('img')
      expect(image.getAttribute('aria-label')).toBe('Quarterly sales. Line chart with 2 series and 3 categories, values from -15 to 30')
      expect(image.querySelector('path')!.namespaceURI).toBe('http://www.w3.org/2000/svg')

      const details = find<HTMLDetailsElement>('details.chart-data')!
      expect(details.open).toBe(false)
      expect(details.querySelector('summary')!.textContent!.trim()).toBe('Data table')
      expect(details.querySelector('caption')!.textContent!.trim()).toBe('Quarterly sales')
      expect(all('tr').map(row => [...row.children].map(cell => cell.textContent!.trim()))).toEqual([
        ['Category', 'Online', 'Store'], ['Q1', '10', '5'], ['Q2', '20', '-15'], ['Q3', '30', 'No data'],
      ])
      expect(all('thead th').every(cell => cell.getAttribute('scope') === 'col')).toBe(true)
      expect(all('tbody th').every(cell => cell.getAttribute('scope') === 'row')).toBe(true)
    })

    it('identifies series in the legend by shape or texture, not only by color', async () => {
      const line = await setup(quarterlySales)
      expect(line.all('.chart-legend-item').map(item => item.textContent!.trim())).toEqual(['Online', 'Store'])
      const [online, store] = line.all('.chart-legend-item .chart-mark[data-kind="marker"]')
      expect(online!.getAttribute('d')).not.toBe(store!.getAttribute('d'))
      expect(store!.dataset.color).toBe('2')

      const bar = await setup({ ...quarterlySales, kind: 'bar' } as ChartTestProps)
      const texture = bar.find('.chart-image .chart-mark[data-kind="texture"]')!
      const pattern = bar.find('pattern')!
      expect(texture.getAttribute('fill')).toBe(`url(#${pattern.id})`)
      expect(pattern.getAttribute('patternUnits')).toBe('userSpaceOnUse')
    })

    it('reads values with a native range input', async () => {
      const { find, cursor, tooltip, focus, move, send } = await setup(quarterlySales)
      expect(cursor().type).toBe('range')
      expect(cursor().getAttribute('aria-label')).toBe('Quarterly sales. Explore values')
      expect([cursor().min, cursor().max, cursor().value]).toEqual(['0', '2', '0'])
      expect(cursor().getAttribute('aria-valuetext')).toBe('Q1: Online 10, Store 5')
      expect(find('.chart-tooltip')).toBeNull()

      await focus()
      expect(tooltip()).toContain('Q1')
      await move(1)
      expect(cursor().value).toBe('1')
      expect(cursor().getAttribute('aria-valuetext')).toBe('Q2: Online 20, Store -15')
      expect(tooltip()).toMatch(/Q2.*20.*Online.*-15.*Store/)
      expect(find('.chart-tooltip')!.getAttribute('aria-hidden')).toBe('true')
      expect(find('.chart-highlight')).not.toBeNull()

      await send(document, new KeyboardEvent('keydown', { key: 'Escape' }))
      expect(find('.chart-tooltip')).toBeNull()
      expect(find('.chart-highlight')).toBeNull()
      await send(cursor(), new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      expect(tooltip()).toContain('Q2')
      cursor().blur()
      await send(cursor(), new Event('blur'))
      expect(find('.chart-tooltip')).toBeNull()
    })

    it('stays out of the surrounding form', async () => {
      const form = document.createElement('form')
      document.body.append(form)
      const edited = vi.fn()
      form.addEventListener('input', edited)
      form.addEventListener('change', edited)
      const { cursor, move, send } = await setup(quarterlySales, form)
      expect(cursor().form).toBeNull()
      expect([...new FormData(form)]).toEqual([])
      await move(2)
      await send(cursor(), new Event('change', { bubbles: true }))
      expect(edited).not.toHaveBeenCalled()
      expect(cursor().getAttribute('aria-valuetext')).toBe('Q3: Online 30, Store No data')
    })

    it('follows the pointer and keeps a touched value until a press elsewhere', async () => {
      const { find, cursor, tooltip, point, send } = await setup(quarterlySales)
      await point('pointermove', 620, 100)
      expect(tooltip()).toContain('Q3')
      expect(cursor().value).toBe('2')
      expect(cursor().getAttribute('aria-valuetext')).toContain('Q3')
      await point('pointerleave', 0, 0)
      expect(find('.chart-tooltip')).toBeNull()

      await point('pointerdown', 330, 100, 'touch')
      await point('pointerleave', 0, 0, 'touch')
      expect(tooltip()).toContain('Q2')
      await send(document.body, new MouseEvent('pointerdown', { bubbles: true, composed: true }))
      await send(document.body, new MouseEvent('pointerup', { bubbles: true, composed: true }))
      expect(find('.chart-tooltip')).toBeNull()
    })

    it('keeps the focused value when the pointer leaves', async () => {
      const { tooltip, focus, point } = await setup(quarterlySales)
      await focus()
      await point('pointermove', 620, 100)
      await point('pointerleave', 0, 0)
      expect(tooltip()).toContain('Q3')
    })

    it('lets the pointer rest on the readout and a press keep the focus', async () => {
      const { find, tooltip, focus, point, send } = await setup(quarterlySales)
      await point('pointermove', 330, 100)
      const move = new MouseEvent('pointermove', { bubbles: true, clientX: 50, clientY: 220 })
      await send(find('.chart-tooltip-title')!, move)
      expect(tooltip()).toContain('Q2')

      const unfocused = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
      await send(find('.chart-image')!, unfocused)
      expect(unfocused.defaultPrevented).toBe(false)
      await focus()
      const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
      await send(find('.chart-image')!, press)
      expect(press.defaultPrevented).toBe(true)
    })

    it('uses Escape for an open readout before a surrounding dialog sees it', async () => {
      const seen: boolean[] = []
      const dialog = (event: KeyboardEvent) => { seen.push(event.defaultPrevented) }
      document.addEventListener('keydown', dialog)
      const { focus, send, cursor } = await setup(quarterlySales)
      await focus()
      const escape = () => new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      await send(cursor(), escape())
      await send(cursor(), escape())
      document.removeEventListener('keydown', dialog)
      expect(seen).toEqual([true, false])
    })

    it('redraws at the measured width', async () => {
      const { view, find } = await setup(quarterlySales)
      const cell = find('tbody td')
      expect(find('.chart-image')!.getAttribute('viewBox')).toBe('0 0 640 280')
      const observer = [...observers].find(({ target }) => target === find('.chart-plot'))!
      observer.callback([{ target: observer.target, borderBoxSize: [{ inlineSize: 320.4, blockSize: 280 }] } as unknown as ResizeObserverEntry], {} as ResizeObserver)
      await view.flush()
      expect(find('.chart-image')!.getAttribute('viewBox')).toBe('0 0 320 280')
      // An open table keeps its cells, and with them a screen reader's position.
      expect(find('tbody td')).toBe(cell)
    })

    it('follows new data and keeps the explored point in range', async () => {
      const { view, find, all, cursor, focus, move } = await setup(quarterlySales)
      await focus()
      await move(2)
      await view.update({ kind: 'line', label: 'Sales', categories: ['Jan'], series: [{ name: 'Online', values: [7] }] })
      await view.flush()
      expect(find('.chart-title')!.textContent!.trim()).toBe('Sales')
      expect(find('figure')!.hasAttribute('aria-describedby')).toBe(false)
      expect([cursor().max, cursor().value]).toEqual(['0', '0'])
      expect(cursor().getAttribute('aria-valuetext')).toBe('Jan: 7')
      expect(find('.chart-legend')).toBeNull()
      expect(all('tbody tr')).toHaveLength(1)

      await view.update({ kind: 'line', label: 'Sales', categories: [], series: [] })
      await view.flush()
      expect(find('.chart-empty')!.textContent!.trim()).toBe('No data to display')
      // Focus survives a refresh that is briefly empty, but Tab does not stop at an empty chart.
      expect(document.activeElement).toBe(cursor())
      expect(cursor().tabIndex).toBe(-1)
      expect(cursor().getAttribute('aria-valuetext')).toBe('No data to display')
      expect(find('table')).toBeNull()
      expect(find('.chart-tooltip')).toBeNull()

      await view.update(quarterlySales)
      await view.flush()
      expect(cursor().tabIndex).toBe(0)
      // The value must agree with the spoken text again, so `max` has to grow first.
      expect([cursor().max, cursor().value]).toEqual(['2', '2'])
      expect(cursor().getAttribute('aria-valuetext')).toContain('Q3')
      await move(1)
      expect(cursor().getAttribute('aria-valuetext')).toContain('Q2')
    })

    it('explores a range longer than the default slider maximum', async () => {
      const values = Array.from({ length: 150 }, (_, index) => index)
      const { cursor, move } = await setup({ kind: 'line', label: 'Long', categories: values.map(value => `Day ${value}`), series: [{ name: 'Visits', values }] })
      await move(140)
      expect(cursor().value).toBe('140')
      expect(cursor().getAttribute('aria-valuetext')).toBe('Day 140: 140')
    })

    it('shows the donut total, then the explored slice, in the center', async () => {
      const { find, all, focus, move, cursor, tooltip } = await setup(budget)
      expect(all('.chart-image .chart-mark[data-kind="slice"]')).toHaveLength(2)
      expect(all('.chart-legend-item').map(item => item.textContent!.replace(/\s+/g, ' ').trim())).toEqual(['Rent 60', 'Food 40', 'Refund -10'])
      expect(find('.chart-center')!.textContent).toMatch(/100\s*Total/)
      await focus()
      await move(1)
      expect(find('.chart-center')).toBeNull()
      expect(find('.chart-tooltip')!.dataset.side).toBe('center')
      expect(tooltip()).toMatch(/Food.*40.*40%/)
      expect(cursor().getAttribute('aria-valuetext')).toBe('Food: 40, 40%')
    })

    it('hides a repeated title visually and localizes built-in text', async () => {
      const { view, find } = await setup({ ...budget, hideLabel: true, labels: { dataTable: 'Таблиця даних', explore: 'Переглянути значення' } })
      expect(find('.chart-caption')!.hasAttribute('data-hidden')).toBe(true)
      expect(find('summary')!.textContent!.trim()).toBe('Таблиця даних')
      expect(find('.chart-cursor')!.getAttribute('aria-label')).toBe('Budget. Переглянути значення')
      await view.update({ ...budget, hideTotal: true } as ChartTestProps)
      await view.flush()
      expect(find('.chart-caption')!.hasAttribute('data-hidden')).toBe(false)
      expect(find('.chart-center')).toBeNull()
    })

    it('releases its observer and document listeners', async () => {
      const added = vi.spyOn(document, 'addEventListener')
      const { view, focus } = await setup(quarterlySales)
      await focus()
      const signals = added.mock.calls.filter(([type]) => type === 'keydown' || type === 'pointerdown')
        .flatMap(([, , options]) => (typeof options === 'object' && options.signal ? [options.signal] : []))
      expect(signals).toHaveLength(2)
      expect(observers.size).toBe(1)
      views.splice(0)
      await view.destroy()
      expect(observers.size).toBe(0)
      expect(signals.every(signal => signal.aborted)).toBe(true)
      added.mockRestore()
    })
  })
}
