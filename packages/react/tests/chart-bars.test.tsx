import { StrictMode, act } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import {
  annotatedLineProps,
  areaChartProps,
  chartBarsContract,
  comboChartProps,
  smallMultiplesProps,
  stackedBarsProps,
} from '../../core/test-support/chart-bars-contract.js'
import type { ChartBarsTestProps } from '../../core/test-support/chart-bars-contract.js'
import { expectUniqueIds } from '../../core/test-support/chart-contract.js'
import { AreaChart, BarChart, ComboChart, LineChart, SmallMultiples } from '../src/chart.js'

const Example = (props: ChartBarsTestProps) => {
  if (props.kind === 'bar') { const { kind, ...options } = props; return <BarChart {...options} /> }
  if (props.kind === 'area') { const { kind, ...options } = props; return <AreaChart {...options} /> }
  if (props.kind === 'combo') { const { kind, ...options } = props; return <ComboChart {...options} /> }
  if (props.kind === 'multiples') { const { kind, ...options } = props; return <SmallMultiples {...options} /> }
  const { kind, ...options } = props
  return <LineChart {...options} />
}

chartBarsContract('React', async (initial, container) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const root = createRoot(container)
  const render = async (props: ChartBarsTestProps) => { await act(async () => root.render(<StrictMode><Example {...props} /></StrictMode>)) }
  await render(initial)
  return {
    container,
    update: render,
    flush: async () => { await act(async () => {}) },
    destroy: async () => { await act(async () => root.unmount()) },
  }
})

afterEach(() => { vi.restoreAllMocks(); document.body.replaceChildren() })

it('hydrates AreaChart, ComboChart, annotated LineChart, stacked BarChart, and SmallMultiples without a mismatch', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const tree = (
    <>
      <Example {...stackedBarsProps} />
      <Example {...areaChartProps} />
      <Example {...comboChartProps} />
      <Example {...annotatedLineProps} />
      <Example {...smallMultiplesProps} />
    </>
  )
  const html = renderToString(tree)
  const container = document.createElement('div')
  document.body.append(container)
  container.innerHTML = html
  const before = container.querySelector('.chart-image')!
  const recoverable = vi.fn()
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const root = await act(async () => hydrateRoot(container, tree, { onRecoverableError: recoverable }))
  expect(recoverable).not.toHaveBeenCalled()
  expect(error).not.toHaveBeenCalled()
  expect(container.querySelector('.chart-image')).toBe(before)
  expectUniqueIds(container, 6)
  await act(async () => root.unmount())
})
