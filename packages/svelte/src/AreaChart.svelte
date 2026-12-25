<script lang="ts">
  import { areaChartView } from '@umstack/core'
  import ChartFrame from './ChartFrame.svelte'
  import type { AreaChartProps } from './chart.js'

  let {
    label, description, hideLabel, locale, formatValue, labels,
    categories, series, height, stacked, zeroBaseline, min, max, targets, ranges, comparison, hideLegend,
    ...rest
  }: AreaChartProps = $props()
  const create = (id: string, width?: number) => areaChartView({
    label, description, hideLabel, locale, formatValue, labels,
    categories, series, height, stacked, zeroBaseline, min, max, targets, ranges, comparison, hideLegend,
  }, id, width)
</script>

<ChartFrame {...rest} {create} />
