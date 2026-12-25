import { StrictMode, act } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import {
  chartShapesContract,
  cpuGauge,
  examScores,
  type ChartShapeTestProps,
} from '../../core/test-support/chart-shapes-contract.js'
import { Histogram } from '../src/histogram.js'
import { ScatterChart } from '../src/scatter-chart.js'
import { Gauge } from '../src/gauge.js'
import { FunnelChart } from '../src/funnel-chart.js'
import { Treemap } from '../src/treemap.js'
import { LiveChart } from '../src/live-chart.js'

const Example = (props: ChartShapeTestProps) => {
  switch (props.kind) {
    case 'histogram': { const { kind, ...rest } = props; return <Histogram {...rest} /> }
    case 'scatter-chart': { const { kind, ...rest } = props; return <ScatterChart {...rest} /> }
    case 'gauge': { const { kind, ...rest } = props; return <Gauge {...rest} /> }
    case 'funnel-chart': { const { kind, ...rest } = props; return <FunnelChart {...rest} /> }
    case 'treemap': { const { kind, ...rest } = props; return <Treemap {...rest} /> }
    case 'live-chart': { const { kind, ...rest } = props; return <LiveChart {...rest} /> }
  }
}

chartShapesContract('React', async (initial, container) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const root = createRoot(container)
  const render = async (props: ChartShapeTestProps) => {
    await act(async () => root.render(<StrictMode><Example {...props} /></StrictMode>))
  }
  await render(initial)
  return {
    container,
    update: render,
    flush: async () => { await act(async () => {}) },
    destroy: async () => { await act(async () => root.unmount()) },
  }
})

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

it('hydrates server-rendered chart shapes without a mismatch', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const tree = <><Example {...examScores} /><Example {...cpuGauge} /></>
  const html = renderToString(tree)
  expect(html).toContain('Exam scores. Histogram')
  expect(html).toContain('Server load')
  const container = document.createElement('div')
  document.body.append(container)
  container.innerHTML = html
  const recoverable = vi.fn()
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const root = await act(async () => hydrateRoot(container, tree, { onRecoverableError: recoverable }))
  expect(recoverable).not.toHaveBeenCalled()
  expect(error).not.toHaveBeenCalled()
  await act(async () => root.unmount())
})
