import '@angular/compiler'
import { createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { chartShapesContract, type ChartShapeTestProps } from '../../core/test-support/chart-shapes-contract.js'
import { UmHistogram } from '../dist/histogram.js'
import { UmScatterChart } from '../dist/scatter-chart.js'
import { UmGauge } from '../dist/gauge.js'
import { UmFunnelChart } from '../dist/funnel-chart.js'
import { UmTreemap } from '../dist/treemap.js'
import { UmRadarChart } from '../dist/radar-chart.js'
import { UmSankeyChart } from '../dist/sankey-chart.js'
import { UmCandlestickChart } from '../dist/candlestick-chart.js'
import { UmSunburstChart } from '../dist/sunburst-chart.js'
import { UmLiveChart } from '../dist/live-chart.js'
import { UmInteractiveChart } from '../dist/interactive-chart.js'
import { provideUmI18n } from '../dist/i18n.js'

const baseInputs = ['label', 'description', 'hideLabel', 'locale', 'formatValue', 'labels', 'exportable', 'exportFilename']
const zoomInputs = ['zoomable', 'zoomOptions']
const inputsByKind: Record<ChartShapeTestProps['kind'], string[]> = {
  histogram: [...baseInputs, ...zoomInputs, 'values', 'bins', 'binEdges', 'min', 'max', 'density', 'color', 'height'],
  'scatter-chart': [...baseInputs, ...zoomInputs, 'series', 'xLabel', 'yLabel', 'formatX', 'formatY', 'xMin', 'xMax', 'yMin', 'yMax', 'height'],
  gauge: [...baseInputs, 'value', 'min', 'max', 'unit', 'target', 'targetLabel', 'zones', 'color', 'size', 'startAngle', 'endAngle'],
  'funnel-chart': [...baseInputs, 'stages', 'height', 'showPercentages'],
  treemap: [...baseInputs, ...zoomInputs, 'items', 'height'],
  'radar-chart': [...baseInputs, 'categories', 'series', 'min', 'max', 'hideArea', 'height'],
  'sankey-chart': [...baseInputs, ...zoomInputs, 'links', 'nodes', 'height'],
  'candlestick-chart': [...baseInputs, ...zoomInputs, 'items', 'risingColor', 'fallingColor', 'min', 'max', 'height'],
  'sunburst-chart': [...baseInputs, 'items', 'maxDepth', 'size', 'hideTotal'],
  'live-chart': [...baseInputs, ...zoomInputs, 'categories', 'series', 'windowSize', 'yMin', 'yMax', 'domainPadding', 'shrinkRate', 'zeroBaseline', 'paused', 'pendingCount', 'gutterWidth', 'height'],
  'interactive-chart': [
    ...baseInputs, ...zoomInputs,
    'type', 'categories', 'series', 'items', 'layout', 'stacked', 'size', 'hideTotal', 'height', 'barLayout', 'zeroBaseline', 'secondaryZeroBaseline',
    'primaryAxisLabel', 'secondaryAxisLabel', 'formatSecondaryValue', 'min', 'max', 'secondaryMin', 'secondaryMax',
    'targets', 'ranges', 'comparison', 'hideLegend',
  ],
}
const booleanInputs = new Set(['hideLabel', 'zoomable', 'exportable', 'density', 'stacked', 'hideTotal', 'hideLegend', 'hideArea'])
const trueDefaultInputs = new Set(['showPercentages', 'secondaryZeroBaseline'])

const components = {
  histogram: UmHistogram,
  'scatter-chart': UmScatterChart,
  gauge: UmGauge,
  'funnel-chart': UmFunnelChart,
  treemap: UmTreemap,
  'radar-chart': UmRadarChart,
  'sankey-chart': UmSankeyChart,
  'candlestick-chart': UmCandlestickChart,
  'sunburst-chart': UmSunburstChart,
  'live-chart': UmLiveChart,
  'interactive-chart': UmInteractiveChart,
}

chartShapesContract('Angular', async (initial, container) => {
  const language = signal(initial.language ?? {})
  const app = await createApplication({
    providers: [provideZonelessChangeDetection(), ...(initial.language ? [provideUmI18n(language)] : [])],
  })
  const ref = createComponent(components[initial.kind] as typeof UmHistogram, {
    environmentInjector: app.injector,
    hostElement: container,
  })
  let onPausedChange = initial.kind === 'live-chart' ? initial.onPausedChange : undefined
  let { onExport } = initial
  ;(ref.instance as UmHistogram).chartExport.subscribe(({ format, filename }) => onExport?.(format, filename))
  if (initial.kind === 'live-chart') {
    (ref.instance as unknown as UmLiveChart).pausedChange.subscribe(paused => onPausedChange?.(paused))
  }
  const update = (props: ChartShapeTestProps) => {
    onPausedChange = props.kind === 'live-chart' ? props.onPausedChange : undefined
    onExport = props.onExport
    if (props.language) language.set(props.language)
    for (const name of inputsByKind[props.kind]) {
      const value: unknown = Reflect.get(props, name)
      const fallback = booleanInputs.has(name) ? false
        : name === 'zeroBaseline' ? props.kind === 'interactive-chart'
          : trueDefaultInputs.has(name) ? true : undefined
      ref.setInput(name, value ?? fallback)
    }
    app.tick()
  }
  update(initial)
  app.attachView(ref.hostView)
  app.tick()
  return {
    container,
    update,
    flush: () => app.tick(),
    destroy: () => { ref.destroy(); app.destroy() },
  }
})
