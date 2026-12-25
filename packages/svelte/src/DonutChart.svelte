<script lang="ts">
  import { donutChartView } from '@umstack/core'
  import ChartFrame from './ChartFrame.svelte'
  import type { DonutChartProps } from './chart.js'

  let {
    label, description, hideLabel, locale, formatValue, labels,
    items, size, hideTotal,
    ...rest
  }: DonutChartProps = $props()
  const create = (id: string) => donutChartView({
    label, description, hideLabel, locale, formatValue, labels, items, size, hideTotal,
  }, id)
</script>

<ChartFrame {...rest} {create} />
