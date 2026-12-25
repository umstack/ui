import { createApp, h, nextTick, shallowRef } from 'vue'
import { smallChartContract } from '../../core/test-support/small-chart-contract.js'
import type { SmallChartTestProps } from '../../core/test-support/small-chart-contract.js'
import { CalendarHeatmap, Heatmap, Sparkline } from '../src/chart.js'

const components = { sparkline: Sparkline, heatmap: Heatmap, 'calendar-heatmap': CalendarHeatmap }

smallChartContract('Vue', (initial, container) => {
  const props = shallowRef<SmallChartTestProps>(initial)
  const app = createApp({ render: () => {
    const { kind, ...options } = props.value
    return h(components[kind] as typeof Heatmap, options as never)
  } })
  app.mount(container)
  return {
    container,
    update: async next => { props.value = next; await nextTick() },
    flush: () => nextTick(),
    destroy: () => app.unmount(),
  }
})
