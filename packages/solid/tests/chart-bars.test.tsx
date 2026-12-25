import { render } from '@solidjs/web'
import { createSignal, flush } from 'solid-js'
import { chartBarsContract } from '../../core/test-support/chart-bars-contract.js'
import type { ChartBarsTestProps } from '../../core/test-support/chart-bars-contract.js'
import { AreaChart, BarChart, ComboChart, LineChart, SmallMultiples } from '../src/chart.js'

chartBarsContract('Solid', ({ kind, ...initial }, container) => {
  const Chart = {
    bar: BarChart,
    line: LineChart,
    area: AreaChart,
    combo: ComboChart,
    multiples: SmallMultiples,
  }[kind] as (props: object) => ReturnType<typeof LineChart>
  const [props, setProps] = createSignal<object>(initial)
  const dispose = render(() => <Chart {...props()} />, container)
  flush()
  return {
    container,
    update: ({ kind: _, ...next }: ChartBarsTestProps) => { setProps(next); flush() },
    flush: () => flush(),
    destroy: dispose,
  }
})
