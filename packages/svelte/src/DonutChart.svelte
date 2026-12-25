<script lang="ts">
  import { donutChartView } from '@umstack/core'
  import ChartFrame from './ChartFrame.svelte'
  import type { DonutChartProps } from './chart.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    items, size, hideTotal,
    ...rest
  }: DonutChartProps = $props()
  const contextI18n = useI18n()
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string) => donutChartView({
    label, description, hideLabel, locale: locale ?? resolvedI18n.locale, i18n: resolvedI18n, formatValue, labels, items, size, hideTotal,
  }, id)
</script>

<ChartFrame {...rest} {create} />
