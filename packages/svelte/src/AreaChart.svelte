<script lang="ts">
  import { areaChartView } from '@umstack/core'
  import ChartFrame from './ChartFrame.svelte'
  import type { AreaChartProps } from './chart.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    categories, series, height, stacked, zeroBaseline, min, max, targets, ranges, comparison, hideLegend,
    ...rest
  }: AreaChartProps = $props()
  const contextI18n = useI18n()
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string, width?: number) => areaChartView({
    label, description, hideLabel, locale: locale ?? resolvedI18n.locale, i18n: resolvedI18n, formatValue, labels,
    categories, series, height, stacked, zeroBaseline, min, max, targets, ranges, comparison, hideLegend,
  }, id, width)
</script>

<ChartFrame {...rest} {create} />
