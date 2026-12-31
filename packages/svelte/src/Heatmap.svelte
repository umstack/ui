<script lang="ts">
  import { heatmapView } from '@umstack/core'
  import ChartFrame from './ChartFrame.svelte'
  import type { HeatmapProps } from './chart.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    rows, columns, values, color, min, max, rowHeight,
    ...rest
  }: HeatmapProps = $props()
  const contextI18n = useI18n()
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string, width?: number) => heatmapView({
    label, description, hideLabel, locale: locale ?? resolvedI18n.locale, i18n: resolvedI18n, formatValue, labels,
    rows, columns, values, color, min, max, rowHeight,
  }, id, width)
</script>

<ChartFrame {...rest} {create} />
