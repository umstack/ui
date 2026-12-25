import { render } from '@solidjs/web'
import { createSignal, flush } from 'solid-js'
import { expect, it } from 'vitest'
import { smallChartContract } from '../../core/test-support/small-chart-contract.js'
import type { SmallChartTestProps } from '../../core/test-support/small-chart-contract.js'
import { CalendarHeatmap, Heatmap, Sparkline } from '../src/chart.js'

const components = { sparkline: Sparkline, heatmap: Heatmap, 'calendar-heatmap': CalendarHeatmap }

smallChartContract('Solid', ({ kind, ...initial }, container) => {
  const Chart = components[kind] as (props: object) => ReturnType<typeof Heatmap>
  const [props, setProps] = createSignal<object>(initial)
  const dispose = render(() => <Chart {...props()} />, container)
  flush()
  return {
    container,
    update: ({ kind: _, ...next }: SmallChartTestProps) => { setProps(next); flush() },
    flush: () => flush(),
    destroy: dispose,
  }
})

it('forwards attributes without leaking chart options', () => {
  const container = document.createElement('div')
  const dispose = render(() => <>
    <Sparkline id="trend" class="wide" label="Trend" values={[1]} min={0} color={2} />
    <CalendarHeatmap id="days" label="Days" items={[]} year={2026} firstDayOfWeek="mon" />
  </>, container)
  expect(container.querySelector('#trend')!.getAttributeNames().sort()).toEqual(['class', 'id'])
  expect(container.querySelector('#trend')!.className).toBe('sparkline wide')
  expect(container.querySelector('#days')!.getAttributeNames().sort()).toEqual(['aria-labelledby', 'class', 'data-type', 'id'])
  dispose()
})
