import { StrictMode, Suspense, act, startTransition, use, useState } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import {
  chartShapesContract,
  cpuGauge,
  examScores,
  latencyLive,
  type ChartShapeTestProps,
} from '../../core/test-support/chart-shapes-contract.js'
import { Histogram } from '../src/histogram.js'
import { ScatterChart } from '../src/scatter-chart.js'
import { Gauge } from '../src/gauge.js'
import { FunnelChart } from '../src/funnel-chart.js'
import { Treemap } from '../src/treemap.js'
import { RadarChart } from '../src/radar-chart.js'
import { SankeyChart } from '../src/sankey-chart.js'
import { CandlestickChart } from '../src/candlestick-chart.js'
import { SunburstChart } from '../src/sunburst-chart.js'
import { LiveChart } from '../src/live-chart.js'
import { InteractiveChart } from '../src/interactive-chart.js'
import { I18nProvider } from '../src/i18n.js'

const Example = ({ language, ...props }: ChartShapeTestProps) => (language ? <I18nProvider {...language}><Chart {...props} /></I18nProvider> : <Chart {...props} />)

const Chart = (props: ChartShapeTestProps) => {
  switch (props.kind) {
    case 'histogram': { const { kind, ...rest } = props; return <Histogram {...rest} /> }
    case 'scatter-chart': { const { kind, ...rest } = props; return <ScatterChart {...rest} /> }
    case 'gauge': { const { kind, ...rest } = props; return <Gauge {...rest} /> }
    case 'funnel-chart': { const { kind, ...rest } = props; return <FunnelChart {...rest} /> }
    case 'treemap': { const { kind, ...rest } = props; return <Treemap {...rest} /> }
    case 'radar-chart': { const { kind, ...rest } = props; return <RadarChart {...rest} /> }
    case 'sankey-chart': { const { kind, ...rest } = props; return <SankeyChart {...rest} /> }
    case 'candlestick-chart': { const { kind, ...rest } = props; return <CandlestickChart {...rest} /> }
    case 'sunburst-chart': { const { kind, ...rest } = props; return <SunburstChart {...rest} /> }
    case 'live-chart': { const { kind, ...rest } = props; return <LiveChart {...rest} /> }
    case 'interactive-chart': { const { kind, ...rest } = props; return <InteractiveChart {...rest} /> }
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

it('keeps the value axis of a live chart when React throws a render away', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const never = new Promise<never>(() => {})
  const Suspend = () => use(never)
  let show!: (state: { p50: number[]; suspend?: boolean }) => void
  const App = () => {
    const [{ p50, suspend }, setState] = useState<{ p50: number[]; suspend?: boolean }>({ p50: [42, 44, 41, 45] })
    show = setState
    const { kind, ...props } = latencyLive
    return <>
      <LiveChart {...props} series={[{ name: 'p50', values: p50 }]} />
      {suspend && <Suspend />}
    </>
  }
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(<Suspense><App /></Suspense>))
  const axis = () => [...container.querySelectorAll('.chart-axis')].map(({ textContent }) => textContent)
  const before = axis()
  // This render reads the outlier, but it never reaches the page.
  await act(async () => startTransition(() => show({ p50: [42, 44, 41, 9000], suspend: true })))
  expect(axis()).toEqual(before)
  await act(async () => show({ p50: [42, 44, 41, 44] }))
  expect(axis()).toEqual(before)
  await act(async () => root.unmount())
})
