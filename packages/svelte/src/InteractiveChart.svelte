<script lang="ts">
  import { interactiveChartView } from '@umstack/core'
  import type { ChartZoomViewport } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import type { InteractiveChartProps } from './interactive-chart.js'
  import '@umstack/core/css/interactive-chart'

  let {
    label, description, hideLabel, locale, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename, onExport,
    type, categories, series, items, layout, stacked, size, hideTotal, height, barLayout, zeroBaseline, secondaryZeroBaseline,
    primaryAxisLabel, secondaryAxisLabel, formatSecondaryValue, min, max, secondaryMin, secondaryMax,
    targets, ranges, comparison, hideLegend,
    ...rest
  }: InteractiveChartProps = $props()
  const create = (id: string, width?: number, zoom?: ChartZoomViewport) => interactiveChartView({
    label, description, hideLabel, locale, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename,
    type, categories, series, items, layout, stacked, size, hideTotal, height, barLayout, zeroBaseline, secondaryZeroBaseline,
    primaryAxisLabel, secondaryAxisLabel, formatSecondaryValue, min, max, secondaryMin, secondaryMax,
    targets, ranges, comparison, hideLegend,
  }, id, width, zoom)
</script>

<ChartShapeFrame {...rest} {create} {onExport} />
