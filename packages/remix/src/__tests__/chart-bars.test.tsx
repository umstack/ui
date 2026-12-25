import { createRoot } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import { expect, it } from 'vitest'
import {
  areaChartProps,
  chartBarsContract,
  comboChartProps,
  smallMultiplesProps,
} from '../../../core/test-support/chart-bars-contract.js'
import type { ChartBarsTestProps } from '../../../core/test-support/chart-bars-contract.js'
import { AreaChart, BarChart, ComboChart, LineChart, SmallMultiples } from '../chart.js'

const node = (props: ChartBarsTestProps) => {
  if (props.kind === 'bar') { const { kind, ...options } = props; return <BarChart {...options} /> }
  if (props.kind === 'area') { const { kind, ...options } = props; return <AreaChart {...options} /> }
  if (props.kind === 'combo') { const { kind, ...options } = props; return <ComboChart {...options} /> }
  if (props.kind === 'multiples') { const { kind, ...options } = props; return <SmallMultiples {...options} /> }
  const { kind, ...options } = props
  return <LineChart {...options} />
}

chartBarsContract('Remix', (props, container) => {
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

it('renders identical AreaChart, ComboChart, and SmallMultiples paths on server and client', async () => {
  for (const sample of [areaChartProps, comboChartProps, smallMultiplesProps]) {
    const html = await renderToString(node(sample))
    const server = document.createElement('div')
    server.innerHTML = html
    const client = document.createElement('div')
    const root = createRoot(client)
    root.render(node(sample))
    root.flush()
    const drawing = (host: HTMLElement) => [...host.querySelectorAll('.chart-image path')].map(path => path.getAttribute('d'))
    expect(drawing(server).length).toBeGreaterThan(2)
    expect(drawing(server)).toEqual(drawing(client))
    root.dispose()
  }
})
