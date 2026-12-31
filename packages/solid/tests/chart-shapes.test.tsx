import { render } from '@solidjs/web'
import { createSignal, flush } from 'solid-js'
import { chartShapesContract, type ChartShapeTestProps } from '../../core/test-support/chart-shapes-contract.js'
import { Histogram } from '../src/histogram.js'
import { ScatterChart } from '../src/scatter-chart.js'
import { Gauge } from '../src/gauge.js'
import { FunnelChart } from '../src/funnel-chart.js'
import { Treemap } from '../src/treemap.js'
import { LiveChart } from '../src/live-chart.js'
import { InteractiveChart } from '../src/interactive-chart.js'

const components = {
  histogram: Histogram,
  'scatter-chart': ScatterChart,
  gauge: Gauge,
  'funnel-chart': FunnelChart,
  treemap: Treemap,
  'live-chart': LiveChart,
  'interactive-chart': InteractiveChart,
}

chartShapesContract('Solid', ({ kind, ...initial }, container) => {
  const Chart = components[kind] as (props: object) => ReturnType<typeof Histogram>
  const [props, setProps] = createSignal<object>(initial)
  const dispose = render(() => <Chart {...props()} />, container)
  flush()
  return {
    container,
    update: ({ kind: _, ...next }: ChartShapeTestProps) => { setProps(next); flush() },
    flush: () => flush(),
    destroy: dispose,
  }
})
