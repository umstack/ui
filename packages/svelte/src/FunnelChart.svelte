<script lang="ts">
  import { funnelChartView } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import type { FunnelChartProps } from './funnel-chart.js'
  import '@umstack/core/css/funnel-chart'

  let {
    label, description, hideLabel, locale, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename, onExport,
    stages, height, showPercentages,
    ...rest
  }: FunnelChartProps = $props()
  const create = (id: string, width?: number) => funnelChartView({
    label, description, hideLabel, locale, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename,
    stages, height, showPercentages,
  }, id, width)
</script>

<ChartShapeFrame {...rest} {create} {onExport} />
