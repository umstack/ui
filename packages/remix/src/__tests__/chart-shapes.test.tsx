import { createRoot } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import { expect, it } from 'vitest'
import { chartShapesContract, examScores, type ChartShapeTestProps } from '../../../core/test-support/chart-shapes-contract.js'
import { Histogram } from '../histogram.js'
import { ScatterChart } from '../scatter-chart.js'
import { Gauge } from '../gauge.js'
import { FunnelChart } from '../funnel-chart.js'
import { Treemap } from '../treemap.js'
import { LiveChart } from '../live-chart.js'
import { InteractiveChart } from '../interactive-chart.js'

const node = (props: ChartShapeTestProps) => {
  switch (props.kind) {
    case 'histogram': { const { kind, ...rest } = props; return <Histogram {...rest} /> }
    case 'scatter-chart': { const { kind, ...rest } = props; return <ScatterChart {...rest} /> }
    case 'gauge': { const { kind, ...rest } = props; return <Gauge {...rest} /> }
    case 'funnel-chart': { const { kind, ...rest } = props; return <FunnelChart {...rest} /> }
    case 'treemap': { const { kind, ...rest } = props; return <Treemap {...rest} /> }
    case 'live-chart': { const { kind, ...rest } = props; return <LiveChart {...rest} /> }
    case 'interactive-chart': { const { kind, ...rest } = props; return <InteractiveChart {...rest} /> }
  }
}

chartShapesContract('Remix', (props, container) => {
  const root = createRoot(container)
  root.render(node(props))
  root.flush()
  return {
    container,
    update: next => { root.render(node(next)); root.flush() },
    flush: () => root.flush(),
    destroy: () => root.dispose(),
  }
})

it('renders identical SVG paths on server and client for Remix chart shapes', async () => {
  const html = await renderToString(node(examScores))
  const server = document.createElement('div')
  server.innerHTML = html
  const client = document.createElement('div')
  const root = createRoot(client)
  root.render(node(examScores))
  root.flush()
  const paths = (el: HTMLElement) => [...el.querySelectorAll('.chart-image path')].map(p => p.getAttribute('d'))
  expect(paths(server).length).toBeGreaterThan(2)
  expect(paths(server)).toEqual(paths(client))
  root.dispose()
})
