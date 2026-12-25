<script lang="ts">
  import { liveChartView } from '@umstack/core'
  import type { ChartZoomViewport } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import type { LiveChartProps } from './live-chart.js'
  import '@umstack/core/css/live-chart'

  let {
    label, description, hideLabel, locale, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename, onExport,
    categories, series, windowSize, yMin, yMax, domainPadding, shrinkRate, zeroBaseline,
    paused, pendingCount, gutterWidth, height, onPausedChange,
    ...rest
  }: LiveChartProps = $props()
  const create = (id: string, width?: number, zoom?: ChartZoomViewport, previousDomain?: readonly [number, number]) => liveChartView({
    label, description, hideLabel, locale, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename,
    categories, series, windowSize, yMin, yMax, domainPadding, shrinkRate, zeroBaseline,
    paused, pendingCount, gutterWidth, height,
  }, id, width, zoom, previousDomain)
</script>

<ChartShapeFrame {...rest} {create} {paused} {onPausedChange} {onExport} />
