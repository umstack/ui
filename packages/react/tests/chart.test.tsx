import { Activity, StrictMode, act, startTransition, Suspense, use } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { chartContract, expectUniqueIds, quarterlyBars, quarterlySales } from '../../core/test-support/chart-contract.js'
import type { ChartTestProps } from '../../core/test-support/chart-contract.js'
import { BarChart, DonutChart, LineChart } from '../src/chart.js'
import type { BarChartProps } from '../src/chart.js'
import { I18nProvider } from '../src/i18n.js'

const Example = (props: ChartTestProps) => {
  if (props.kind === 'line') { const { kind, ...options } = props; return <LineChart {...options} /> }
  if (props.kind === 'bar') { const { kind, ...options } = props; return <BarChart {...options} /> }
  const { kind, ...options } = props
  return <DonutChart {...options} />
}

chartContract('React', async (initial, container) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const root = createRoot(container)
  const render = async (props: ChartTestProps) => { await act(async () => root.render(<StrictMode><Example {...props} /></StrictMode>)) }
  await render(initial)
  return {
    container,
    update: render,
    flush: async () => { await act(async () => {}) },
    destroy: async () => { await act(async () => root.unmount()) },
  }
})

afterEach(() => { vi.restoreAllMocks(); document.body.replaceChildren() })

it('hydrates server markup without a mismatch', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const chart = <><Example {...quarterlySales} /><Example {...quarterlyBars} /></>
  const html = renderToString(chart)
  expect(html).toContain('Line chart with 2 series and 3 categories')
  const container = document.createElement('div')
  document.body.append(container)
  container.innerHTML = html
  const before = container.querySelector('.chart-image')!
  const recoverable = vi.fn()
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const root = await act(async () => hydrateRoot(container, chart, { onRecoverableError: recoverable }))
  expect(recoverable).not.toHaveBeenCalled()
  expect(error).not.toHaveBeenCalled()
  expect(container.querySelector('.chart-image')).toBe(before)
  expectUniqueIds(container)
  await act(async () => root.unmount())
})

it('forwards figure attributes without leaking chart options', async () => {
  const html = renderToString(<LineChart id="sales" className="wide" data-testid="sales" label="Sales" locale="uk" categories={['a']} series={[{ name: 'x', values: [1] }]} height={200} />)
  const container = document.createElement('div')
  container.innerHTML = html
  expect(container.querySelector('figure')!.getAttributeNames().sort()).toEqual(['aria-labelledby', 'class', 'data-testid', 'data-type', 'id'])
  expect(container.querySelector('figure')!.className).toBe('chart wide')
})

it('starts closed again after Activity hid an open readout', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const show = (mode: 'visible' | 'hidden') => act(async () => root.render(
    <Activity mode={mode}><DonutChart label="Shares" items={[{ label: 'A', value: 1 }, { label: 'B', value: 2 }]} /></Activity>,
  ))
  await show('visible')
  await act(async () => container.querySelector<HTMLInputElement>('.chart-cursor')!.focus())
  expect(container.querySelector('.chart-tooltip')).not.toBeNull()
  await show('hidden')
  await show('visible')
  expect(container.querySelector('.chart-tooltip')).toBeNull()
  await act(async () => root.unmount())
})

/** React gives an element new props only when it renders it, and a chart that is not drawn again keeps its marks. */
const propsOf = (node: Element) => Reflect.get(node, Object.keys(node).find(key => key.startsWith('__reactProps$'))!) as unknown

it('draws again only when a parent that renders may bring other data, also when it was changed in place', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const categories = ['A', 'B']
  const series = [{ name: 'Shop', values: [1, 2] }]
  const draw = (props: Partial<BarChartProps> = {}) => act(async () => {
    root.render(<BarChart label="Sales" categories={categories} series={series} {...props} />)
  })
  const cells = () => [...container.querySelectorAll('td')].map(cell => cell.textContent)
  await draw()
  expect(cells()).toEqual(['1', '2'])
  series[0]!.values[1] = 7
  await draw()
  expect(cells()).toEqual(['1', '7'])
  const mark = container.querySelector('.chart-mark')!
  const drawn = propsOf(mark)
  // Equal data in new arrays, as an owner writes it inside its own render.
  await draw({ categories: ['A', 'B'], series: [{ name: 'Shop', values: [1, 7] }] })
  expect(propsOf(mark)).toBe(drawn)
  // The same function can answer differently, so it is asked again.
  let unit = 'pcs'
  const formatValue = (value: number) => `${value} ${unit}`
  await draw({ formatValue })
  unit = 'kg'
  await draw({ formatValue })
  expect(cells()).toEqual(['1 kg', '7 kg'])
  await act(async () => { root.unmount() })
})

it('keeps the drawing inside a language provider, and draws again in a new language', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const draw = (messages: { 'chart.explore': string }) => act(async () => {
    root.render(<I18nProvider locale="uk" messages={messages}><BarChart label="Sales" categories={['A', 'B']} series={[{ name: 'Shop', values: [1, 2] }]} /></I18nProvider>)
  })
  const cursor = () => container.querySelector('.chart-cursor')!.getAttribute('aria-label')
  const first = { 'chart.explore': 'Огляд' }
  await draw(first)
  expect(cursor()).toContain('Огляд')
  const mark = container.querySelector('.chart-mark')!
  const drawn = propsOf(mark)
  await draw(first)
  expect(propsOf(mark)).toBe(drawn)
  await draw({ 'chart.explore': 'Перегляд' })
  expect(cursor()).toContain('Перегляд')
  await act(async () => { root.unmount() })
})

it('redraws from the data its owner gave last, not from equal data it had before', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  let resize = (_width: number) => {}
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: ResizeObserverCallback) {
      resize = width => callback([{ borderBoxSize: [{ inlineSize: width, blockSize: 280 }], contentRect: { width } } as unknown as ResizeObserverEntry], this as unknown as ResizeObserver)
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  })
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const cells = () => [...container.querySelectorAll('td')].map(cell => cell.textContent)
  const draw = (series: BarChartProps['series']) => act(async () => { root.render(<BarChart label="Sales" categories={['A', 'B']} series={series} />) })
  const abandoned = [{ name: 'Shop', values: [1, 2] }]
  await draw(abandoned)
  await draw([{ name: 'Shop', values: [1, 2] }])
  const before = container.querySelector('.chart-image')!.getAttribute('viewBox')
  abandoned[0]!.values[0] = 999
  await act(async () => { resize(420) })
  expect(container.querySelector('.chart-image')!.getAttribute('viewBox')).not.toBe(before)
  expect(cells()).toEqual(['1', '2'])
  await act(async () => { root.unmount() })
})

it('draws an edit in place after a transition with other data was given up', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const never = new Promise<never>(() => {})
  const Wait = ({ waiting }: { waiting: boolean }) => { if (waiting) use(never); return null }
  const series = [{ name: 'Shop', values: [1, 2] }]
  const draw = (data: typeof series, waiting = false) => root.render(
    <Suspense><BarChart label="Sales" categories={['A', 'B']} series={data} /><Wait waiting={waiting} /></Suspense>,
  )
  await act(async () => { draw(series) })
  series[0]!.values[0] = 5
  await act(async () => { startTransition(() => { draw([{ name: 'Shop', values: [9, 9] }], true) }) })
  const cursor = container.querySelector<HTMLInputElement>('.chart-cursor')!
  // Both before React tries the transition again.
  await act(async () => {
    flushSync(() => { cursor.value = '1'; cursor.dispatchEvent(new Event('input', { bubbles: true })) })
    flushSync(() => { draw(series) })
  })
  expect([...container.querySelectorAll('td')].map(cell => cell.textContent)).toEqual(['5', '2'])
  await act(async () => { root.unmount() })
})

it('notices a value deleted in place', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const series = [{ name: 'Shop', values: [1, 2, 3] }]
  const draw = () => act(async () => { root.render(<BarChart label="Sales" categories={['A', 'B', 'C']} series={series} />) })
  await draw()
  delete series[0]!.values[1]
  await draw()
  expect([...container.querySelectorAll('td')].map(cell => cell.textContent)).toEqual(['1', 'No data', '3'])
  await act(async () => { root.unmount() })
})
