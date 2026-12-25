<script lang="ts">
  import { lineChartView } from '@umstack/core'
  import ChartFrame from './ChartFrame.svelte'
  import type { LineChartProps } from './chart.js'

  let {
    label, description, hideLabel, locale, formatValue, labels,
    categories, series, height, zeroBaseline, min, max, targets, ranges, comparison, hideLegend,
    ...rest
  }: LineChartProps = $props()
  const create = (id: string, width?: number) => lineChartView({
    label, description, hideLabel, locale, formatValue, labels,
    categories, series, height, zeroBaseline, min, max, targets, ranges, comparison, hideLegend,
  }, id, width)
</script>

<ChartFrame {...rest} {create} />
