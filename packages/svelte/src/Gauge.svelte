<script lang="ts">
  import { gaugeView } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import type { GaugeProps } from './gauge.js'
  import '@umstack/core/css/gauge'

  let {
    label, description, hideLabel, locale, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename, onExport,
    value, min, max, unit, target, targetLabel, zones, color, size, startAngle, endAngle,
    ...rest
  }: GaugeProps = $props()
  const create = (id: string) => gaugeView({
    label, description, hideLabel, locale, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename,
    value, min, max, unit, target, targetLabel, zones, color, size, startAngle, endAngle,
  }, id)
</script>

<ChartShapeFrame {...rest} {create} {onExport} />
