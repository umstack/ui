<script lang="ts">
  import { comboChartView } from '@umstack/core'
  import ChartFrame from './ChartFrame.svelte'
  import type { ComboChartProps } from './chart.js'

  let {
    label, description, hideLabel, locale, formatValue, labels,
    categories, series, height, barLayout, zeroBaseline, secondaryZeroBaseline,
    primaryAxisLabel, secondaryAxisLabel, formatSecondaryValue,
    min, max, secondaryMin, secondaryMax, targets, ranges, comparison, hideLegend,
    ...rest
  }: ComboChartProps = $props()
  const create = (id: string, width?: number) => comboChartView({
    label, description, hideLabel, locale, formatValue, labels,
    categories, series, height, barLayout, zeroBaseline, secondaryZeroBaseline,
    primaryAxisLabel, secondaryAxisLabel, formatSecondaryValue,
    min, max, secondaryMin, secondaryMax, targets, ranges, comparison, hideLegend,
  }, id, width)
</script>

<ChartFrame {...rest} {create} />
