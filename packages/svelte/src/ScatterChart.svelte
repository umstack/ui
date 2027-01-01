<script lang="ts">
  import { scatterChartView } from '@umstack/core'
  import type { ChartZoomViewport } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import type { ScatterChartProps } from './scatter-chart.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/scatter-chart'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    zoomable, zoomOptions, exportable, exportFilename, onExport,
    series, xLabel, yLabel, formatX, formatY, xMin, xMax, yMin, yMax, height,
    ...rest
  }: ScatterChartProps = $props()
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string, width?: number, zoom?: ChartZoomViewport) => scatterChartView({
    label, description, hideLabel, locale, formatValue, labels, i18n,
    zoomable, zoomOptions, exportable, exportFilename,
    series, xLabel, yLabel, formatX, formatY, xMin, xMax, yMin, yMax, height,
  }, id, width, zoom)
</script>

<ChartShapeFrame {...rest} {create} {onExport} />
