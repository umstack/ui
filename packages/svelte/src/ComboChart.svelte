<script lang="ts">
  import { comboChartView } from '@umstack/core'
  import ChartFrame from './ChartFrame.svelte'
  import type { ComboChartProps } from './chart.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    categories, series, height, barLayout, zeroBaseline, secondaryZeroBaseline,
    primaryAxisLabel, secondaryAxisLabel, formatSecondaryValue,
    min, max, secondaryMin, secondaryMax, targets, ranges, comparison, hideLegend,
    ...rest
  }: ComboChartProps = $props()
  const contextI18n = useI18n()
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string, width?: number) => comboChartView({
    label, description, hideLabel, locale: locale ?? resolvedI18n.locale, i18n: resolvedI18n, formatValue, labels,
    categories, series, height, barLayout, zeroBaseline, secondaryZeroBaseline,
    primaryAxisLabel, secondaryAxisLabel, formatSecondaryValue,
    min, max, secondaryMin, secondaryMax, targets, ranges, comparison, hideLegend,
  }, id, width)
</script>

<ChartFrame {...rest} {create} />
