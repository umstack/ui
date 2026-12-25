import { createApp, createSSRApp, h, nextTick, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, expect, it, vi } from 'vitest'
import {
  annotatedLineProps,
  areaChartProps,
  chartBarsContract,
  comboChartProps,
  smallMultiplesProps,
  stackedBarsProps,
} from '../../core/test-support/chart-bars-contract.js'
import type { ChartBarsTestProps } from '../../core/test-support/chart-bars-contract.js'
import { expectUniqueIds } from '../../core/test-support/chart-contract.js'
import { AreaChart, BarChart, ComboChart, LineChart, SmallMultiples } from '../src/chart.js'

const components = {
  bar: BarChart,
  line: LineChart,
  area: AreaChart,
  combo: ComboChart,
  multiples: SmallMultiples,
}
const node = ({ kind, ...options }: ChartBarsTestProps) => h(components[kind] as typeof LineChart, options as never)

chartBarsContract('Vue', async (initial, container) => {
  const props = shallowRef(initial)
  const app = createApp({ render: () => node(props.value) })
  app.mount(container)
  return {
    container,
    update: async next => { props.value = next; await nextTick() },
    flush: () => nextTick(),
    destroy: () => app.unmount(),
  }
})

afterEach(() => { vi.restoreAllMocks(); document.body.replaceChildren() })

it('hydrates AreaChart, ComboChart, annotated LineChart, stacked BarChart, and SmallMultiples without a mismatch', async () => {
  const example = {
    render: () => h('div', [
      node(stackedBarsProps),
      node(areaChartProps),
      node(comboChartProps),
      node(annotatedLineProps),
      node(smallMultiplesProps),
    ]),
  }
  const container = document.createElement('div')
  document.body.append(container)
  container.innerHTML = await renderToString(createSSRApp(example))
  const before = container.querySelector('.chart-image')!
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const app = createSSRApp(example)
  app.mount(container)
  await nextTick()
  expect(warn).not.toHaveBeenCalled()
  expect(error).not.toHaveBeenCalled()
  expect(container.querySelector('.chart-image')).toBe(before)
  expectUniqueIds(container, 6)
  app.unmount()
})
