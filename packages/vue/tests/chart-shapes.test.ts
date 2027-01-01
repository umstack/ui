import { createApp, createSSRApp, h, nextTick, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, expect, it, vi } from 'vitest'
import {
  chartShapesContract,
  cpuGauge,
  examScores,
  type ChartShapeTestProps,
} from '../../core/test-support/chart-shapes-contract.js'
import { Histogram } from '../src/histogram.js'
import { ScatterChart } from '../src/scatter-chart.js'
import { Gauge } from '../src/gauge.js'
import { FunnelChart } from '../src/funnel-chart.js'
import { Treemap } from '../src/treemap.js'
import { RadarChart } from '../src/radar-chart.js'
import { SankeyChart } from '../src/sankey-chart.js'
import { CandlestickChart } from '../src/candlestick-chart.js'
import { SunburstChart } from '../src/sunburst-chart.js'
import { LiveChart } from '../src/live-chart.js'
import { InteractiveChart } from '../src/interactive-chart.js'
import { I18nProvider } from '../src/i18n.js'

const components = {
  histogram: Histogram,
  'scatter-chart': ScatterChart,
  gauge: Gauge,
  'funnel-chart': FunnelChart,
  treemap: Treemap,
  'radar-chart': RadarChart,
  'sankey-chart': SankeyChart,
  'candlestick-chart': CandlestickChart,
  'sunburst-chart': SunburstChart,
  'live-chart': LiveChart,
  'interactive-chart': InteractiveChart,
}

const chart = ({ kind, ...options }: ChartShapeTestProps) => h(components[kind] as typeof Histogram, options as never)
const node = ({ language, ...props }: ChartShapeTestProps) => (language ? h(I18nProvider, language, () => chart(props)) : chart(props))

chartShapesContract('Vue', async (initial, container) => {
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

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

it('hydrates server-rendered Vue chart shapes without a mismatch', async () => {
  const example = { render: () => h('div', [node(examScores), node(cpuGauge)]) }
  const container = document.createElement('div')
  document.body.append(container)
  container.innerHTML = await renderToString(createSSRApp(example))
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const app = createSSRApp(example)
  app.mount(container)
  await nextTick()
  expect(warn).not.toHaveBeenCalled()
  expect(error).not.toHaveBeenCalled()
  app.unmount()
})
