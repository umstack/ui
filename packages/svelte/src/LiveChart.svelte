<script lang="ts">
  import { liveChartView } from '@umstack/core'
  import type { ChartZoomViewport, LiveChartMemory } from '@umstack/core'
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
  const create = (id: string, width?: number, zoom?: ChartZoomViewport, memory?: LiveChartMemory, pausedHere?: boolean) => liveChartView({
    label, description, hideLabel, locale, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename,
    categories, series, windowSize, yMin, yMax, domainPadding, shrinkRate, zeroBaseline,
    paused, pendingCount, gutterWidth, height,
  }, id, width, zoom, memory, pausedHere)
</script>

<ChartShapeFrame {...rest} {create} {onPausedChange} {onExport} />
