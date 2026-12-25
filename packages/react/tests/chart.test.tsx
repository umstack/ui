import { Activity, StrictMode, act } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { chartContract, expectUniqueIds, quarterlyBars, quarterlySales } from '../../core/test-support/chart-contract.js'
import type { ChartTestProps } from '../../core/test-support/chart-contract.js'
import { BarChart, DonutChart, LineChart } from '../src/chart.js'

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
