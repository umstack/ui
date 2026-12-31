import { describe, expect, it } from 'vitest'
import { chartShapesContract, type ChartShapeTestProps } from '../../../core/test-support/chart-shapes-contract.js'
import '../register.js'

const tagByKind: Record<ChartShapeTestProps['kind'], string> = {
  histogram: 'um-histogram',
  'scatter-chart': 'um-scatter-chart',
  gauge: 'um-gauge',
  'funnel-chart': 'um-funnel-chart',
  treemap: 'um-treemap',
  'live-chart': 'um-live-chart',
  'interactive-chart': 'um-interactive-chart',
}

function applyProps(element: HTMLElement, props: ChartShapeTestProps) {
  const set = (name: string, value: string | number | boolean | undefined) => {
    if (value === undefined || value === false) element.removeAttribute(name)
    else if (value === true) element.setAttribute(name, '')
    else element.setAttribute(name, String(value))
  }
  set('label', props.label)
  set('description', props.description)
  set('hide-label', props.hideLabel)
  set('locale', props.locale)
  if ('zoomable' in props) set('zoomable', props.zoomable)
  set('exportable', props.exportable)
  set('export-filename', props.exportFilename)
  Object.assign(element, { labels: props.labels, formatValue: props.formatValue })
  if ('zoomOptions' in props) Object.assign(element, { zoomOptions: props.zoomOptions })

  switch (props.kind) {
    case 'histogram':
      set('bins', props.bins)
      set('min', props.min)
      set('max', props.max)
      set('density', props.density)
      set('color', props.color)
      set('height', props.height)
      Object.assign(element, { values: props.values, binEdges: props.binEdges })
      break
    case 'scatter-chart':
      set('x-label', props.xLabel)
      set('y-label', props.yLabel)
      set('x-min', props.xMin)
      set('x-max', props.xMax)
      set('y-min', props.yMin)
      set('y-max', props.yMax)
      set('height', props.height)
      Object.assign(element, { series: props.series, formatX: props.formatX, formatY: props.formatY })
      break
    case 'gauge':
      set('min', props.min)
      set('max', props.max)
      set('unit', props.unit)
      set('target', props.target)
      set('target-label', props.targetLabel)
      set('color', props.color)
      set('size', props.size)
      set('start-angle', props.startAngle)
      set('end-angle', props.endAngle)
      Object.assign(element, { value: props.value, zones: props.zones })
      break
    case 'funnel-chart':
      set('height', props.height)
      set('show-percentages', props.showPercentages === false ? 'false' : undefined)
      Object.assign(element, { stages: props.stages })
      break
    case 'treemap':
      set('height', props.height)
      Object.assign(element, { items: props.items })
      break
    case 'live-chart':
      set('window-size', props.windowSize)
      set('y-min', props.yMin)
      set('y-max', props.yMax)
      set('domain-padding', props.domainPadding)
      set('shrink-rate', props.shrinkRate)
      set('zero-baseline', props.zeroBaseline)
      // The element owns its pause, so an absent property leaves the attribute that the button has set.
      if (props.paused !== undefined) set('paused', props.paused)
      set('pending-count', props.pendingCount)
      set('gutter-width', props.gutterWidth)
      set('height', props.height)
      Object.assign(element, { categories: props.categories, series: props.series })
      break
    case 'interactive-chart':
      set('type', props.type)
      set('layout', props.layout)
      set('stacked', props.stacked)
      set('size', props.size)
      set('hide-total', props.hideTotal)
      set('height', props.height)
      set('bar-layout', props.barLayout)
      set('zero-baseline', props.zeroBaseline === false ? 'false' : undefined)
      set('secondary-zero-baseline', props.secondaryZeroBaseline === false ? 'false' : undefined)
      set('primary-axis-label', props.primaryAxisLabel)
      set('secondary-axis-label', props.secondaryAxisLabel)
      set('min', props.min)
      set('max', props.max)
      set('secondary-min', props.secondaryMin)
      set('secondary-max', props.secondaryMax)
      set('hide-legend', props.hideLegend)
      Object.assign(element, {
        categories: props.categories, series: props.series, items: props.items, targets: props.targets, ranges: props.ranges,
        comparison: props.comparison, formatSecondaryValue: props.formatSecondaryValue,
      })
      break
  }
}

chartShapesContract('web', (props, host) => {
  const element = document.createElement(tagByKind[props.kind])
  let onPausedChange = props.kind === 'live-chart' ? props.onPausedChange : undefined
  element.addEventListener('um-paused-change', event => {
    onPausedChange?.((event as CustomEvent<{ paused: boolean }>).detail.paused)
  })
  let { onExport } = props
  element.addEventListener('um-export', event => {
    const { format, filename } = (event as CustomEvent<{ format: 'svg' | 'png' | 'csv'; filename: string }>).detail
    onExport?.(format, filename)
  })
  applyProps(element, props)
  host.append(element)
  const flush = () => new Promise<void>(resolve => queueMicrotask(resolve))
  return {
    container: host,
    update: next => {
      onPausedChange = next.kind === 'live-chart' ? next.onPausedChange : undefined
      onExport = next.onExport
      applyProps(element, next)
    },
    flush,
    destroy: () => { element.remove() },
  }
}, { controlledPause: false })

describe('web chart shapes JSON attribute parsing', () => {
  it('reads JSON attributes cleanly and handles malformed JSON without throwing', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    host.innerHTML = `
      <um-histogram label="Scores" values="[10, 20, 30, 40]" bins="2"></um-histogram>
      <um-funnel-chart label="Broken" stages="{not-json"></um-funnel-chart>
    `
    await new Promise<void>(resolve => queueMicrotask(resolve))
    expect(host.querySelectorAll('um-histogram tbody tr')).toHaveLength(2)
    expect(host.querySelector('um-funnel-chart .chart-empty')!.textContent).toBe('No data to display')
    host.remove()
  })
})
