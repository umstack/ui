import { createRoot } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import { expect, it } from 'vitest'
import { attendance, smallChartContract, visits } from '../../../core/test-support/small-chart-contract.js'
import type { SmallChartTestProps } from '../../../core/test-support/small-chart-contract.js'
import { CalendarHeatmap, Heatmap, Sparkline } from '../chart.js'

const node = ({ kind, ...options }: SmallChartTestProps) => {
  if (kind === 'sparkline') return <Sparkline {...(options as Parameters<typeof Sparkline>[0]['props'])} />
  if (kind === 'heatmap') return <Heatmap {...(options as Parameters<typeof Heatmap>[0]['props'])} />
  return <CalendarHeatmap {...(options as Parameters<typeof CalendarHeatmap>[0]['props'])} />
}

smallChartContract('Remix', (props, container) => {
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

it('renders on the server', async () => {
  const server = document.createElement('div')
  server.innerHTML = await renderToString(<div>{node(visits)}{node(attendance)}</div>)
  expect(server.querySelectorAll('.sparkline-image .chart-mark')).toHaveLength(2)
  expect(server.querySelector('.chart-cursor')!.getAttribute('aria-valuetext')).toBe('Monday, January 26, 2026: 5')
})
