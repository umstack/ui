import { render } from '@solidjs/web'
import { createSignal, flush } from 'solid-js'
import { expect, it } from 'vitest'
import { chartContract, expectUniqueIds } from '../../core/test-support/chart-contract.js'
import type { ChartTestProps } from '../../core/test-support/chart-contract.js'
import { BarChart, DonutChart, LineChart } from '../src/chart.js'

chartContract('Solid', ({ kind, ...initial }, container) => {
  // One mounted component, so updates exercise reactive props instead of a remount.
  const Chart = { line: LineChart, bar: BarChart, donut: DonutChart }[kind] as (props: object) => ReturnType<typeof LineChart>
  const [props, setProps] = createSignal<object>(initial)
  const dispose = render(() => <Chart {...props()} />, container)
  flush()
  return {
    container,
    update: ({ kind: _, ...next }: ChartTestProps) => { setProps(next); flush() },
    flush: () => flush(),
    destroy: dispose,
  }
})

it('puts consumer attributes on the figure and keeps two charts independent', () => {
  const container = document.createElement('div')
  const items = [{ label: 'A', value: 1 }, { label: 'B', value: 2 }]
  const dispose = render(() => <><DonutChart label="First" items={items} class="wide" id="shares" /><DonutChart label="Second" items={items} /></>, container)
  const figure = container.querySelector('figure')!
  expect(figure.className).toBe('chart wide')
  expect(figure.id).toBe('shares')
  expect(figure.hasAttribute('items') || figure.hasAttribute('label')).toBe(false)
  expectUniqueIds(container)
  dispose()
})
