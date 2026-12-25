<script lang="ts">
  import { barChartView } from '@umstack/core'
  import ChartFrame from './ChartFrame.svelte'
  import type { BarChartProps } from './chart.js'

  let {
    label, description, hideLabel, locale, formatValue, labels,
    categories, series, height,
    ...rest
  }: BarChartProps = $props()
  const create = (id: string, width?: number) => barChartView({
    label, description, hideLabel, locale, formatValue, labels, categories, series, height,
  }, id, width)
</script>

<ChartFrame {...rest} {create} />
