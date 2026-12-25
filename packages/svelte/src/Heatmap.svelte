<script lang="ts">
  import { heatmapView } from '@umstack/core'
  import ChartFrame from './ChartFrame.svelte'
  import type { HeatmapProps } from './chart.js'

  let {
    label, description, hideLabel, locale, formatValue, labels,
    rows, columns, values, color, min, max, rowHeight,
    ...rest
  }: HeatmapProps = $props()
  const create = (id: string, width?: number) => heatmapView({
    label, description, hideLabel, locale, formatValue, labels,
    rows, columns, values, color, min, max, rowHeight,
  }, id, width)
</script>

<ChartFrame {...rest} {create} />
