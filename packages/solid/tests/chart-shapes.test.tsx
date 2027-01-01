import { render } from '@solidjs/web'
import { createSignal, flush, omit } from 'solid-js'
import { chartShapesContract, type ChartShapeTestProps } from '../../core/test-support/chart-shapes-contract.js'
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
import { I18nProvider, type I18nConfig } from '../src/i18n.js'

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

chartShapesContract('Solid', ({ kind, ...initial }, container) => {
  const Chart = components[kind] as (props: object) => ReturnType<typeof Histogram>
  const [props, setProps] = createSignal<{ language?: I18nConfig }>(initial)
  const chart = () => <Chart {...omit(props(), 'language')} />
  const dispose = render(() => (initial.language ? <I18nProvider {...props().language}>{chart()}</I18nProvider> : chart()), container)
  flush()
  return {
    container,
    update: ({ kind: _, ...next }: ChartShapeTestProps) => { setProps(next); flush() },
    flush: () => flush(),
    destroy: dispose,
  }
})
