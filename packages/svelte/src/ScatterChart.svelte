<script lang="ts">
  import { scatterChartView } from '@umstack/core'
  import type { ChartZoomViewport } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import type { ScatterChartProps } from './scatter-chart.js'
  import '@umstack/core/css/scatter-chart'

  let {
    label, description, hideLabel, locale, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename, onExport,
    series, xLabel, yLabel, formatX, formatY, xMin, xMax, yMin, yMax, height,
    ...rest
  }: ScatterChartProps = $props()
  const create = (id: string, width?: number, zoom?: ChartZoomViewport) => scatterChartView({
    label, description, hideLabel, locale, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename,
    series, xLabel, yLabel, formatX, formatY, xMin, xMax, yMin, yMax, height,
  }, id, width, zoom)
</script>

<ChartShapeFrame {...rest} {create} {onExport} />
