<script lang="ts">
  import { liveChartView } from '@umstack/core'
  import type { ChartZoomViewport, LiveChartMemory } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import type { LiveChartProps } from './live-chart.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/live-chart'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    zoomable, zoomOptions, exportable, exportFilename, onExport,
    categories, series, windowSize, yMin, yMax, domainPadding, shrinkRate, zeroBaseline,
    paused, pendingCount, gutterWidth, height, onPausedChange,
    ...rest
  }: LiveChartProps = $props()
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string, width?: number, zoom?: ChartZoomViewport, memory?: LiveChartMemory, pausedHere?: boolean) => liveChartView({
    label, description, hideLabel, locale, formatValue, labels, i18n,
    zoomable, zoomOptions, exportable, exportFilename,
    categories, series, windowSize, yMin, yMax, domainPadding, shrinkRate, zeroBaseline,
    paused, pendingCount, gutterWidth, height,
  }, id, width, zoom, memory, pausedHere)
</script>

<ChartShapeFrame {...rest} {create} {onPausedChange} {onExport} />
