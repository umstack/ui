import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import { expect, it } from 'vitest'
import { chartContract, expectUniqueIds, quarterlyBars, quarterlySales } from '../../../core/test-support/chart-contract.js'
import type { ChartTestProps } from '../../../core/test-support/chart-contract.js'
import { BarChart, DonutChart, LineChart } from '../chart.js'

const node = ({ kind, ...options }: ChartTestProps) => {
  if (kind === 'line') return <LineChart {...(options as Parameters<typeof LineChart>[0]['props'])} />
  if (kind === 'bar') return <BarChart {...(options as Parameters<typeof BarChart>[0]['props'])} />
  return <DonutChart {...(options as Parameters<typeof DonutChart>[0]['props'])} />
}

chartContract('Remix', (props, container) => {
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

it('renders the same drawing on the server and in the browser', async () => {
  const html = await renderToString(node(quarterlySales))
  const server = document.createElement('div')
  server.innerHTML = html
  const client = document.createElement('div')
  const root = createRoot(client)
  root.render(node(quarterlySales))
  root.flush()
  const drawing = (host: HTMLElement) => [...host.querySelectorAll('.chart-image path')].map(path => path.getAttribute('d'))
  expect(drawing(server).length).toBeGreaterThan(5)
  expect(drawing(server)).toEqual(drawing(client))
  expect(server.querySelector('.chart-cursor')!.getAttribute('aria-valuetext')).toBe('Q1: Online 10, Store 5')
  root.dispose()
})

it('keeps two charts in one tree independent', () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  root.render(<div>{node(quarterlyBars)}{node(quarterlyBars)}</div>)
  root.flush()
  expectUniqueIds(container)
  root.dispose()
})

it('shows data that the owner replaced or changed in place, also in the same tick as a cursor event, and redraws for nothing else', () => {
  let reads = 0
  let values = [1, 2]
  const series = [{ name: 'Shop', get values() { reads++; return values } }]
  let replaced: typeof series | undefined
  let handle: Handle
  const Owner = (owner: Handle) => {
    handle = owner
    return () => <BarChart label="Sales" categories={['A', 'B']} series={replaced ?? series} />
  }
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  root.render(<Owner />)
  root.flush()
  const cells = () => [...container.querySelectorAll('td')].map(cell => cell.textContent)
  const cursor = container.querySelector<HTMLInputElement>('.chart-cursor')!
  const explore = (value: string) => { cursor.value = value; cursor.dispatchEvent(new Event('input', { bubbles: true })) }
  cursor.focus()
  root.flush()
  reads = 0
  explore('1')
  root.flush()
  expect(container.querySelector('.chart-tooltip-title')!.textContent).toBe('B')
  expect(reads).toBe(0)

  values.push(3)
  values.shift()
  explore('0')
  void handle!.update()
  root.flush()
  expect(cells()).toEqual(['2', '3'])
  values = [4, 5]
  void handle!.update()
  root.flush()
  expect(cells()).toEqual(['4', '5'])
  replaced = [{ name: 'Shop', values: [7, 8] }]
  explore('1')
  void handle!.update()
  root.flush()
  expect(cells()).toEqual(['7', '8'])
  root.dispose()
  container.remove()
})
