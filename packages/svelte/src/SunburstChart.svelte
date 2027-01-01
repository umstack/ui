<script lang="ts">
  import { sunburstChartView } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import { useI18n } from './i18n.svelte.js'
  import type { SunburstChartProps } from './sunburst-chart.js'
  import '@umstack/core/css/sunburst-chart'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    exportable, exportFilename, onExport,
    items, maxDepth, size, hideTotal,
    ...rest
  }: SunburstChartProps = $props()
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string) => sunburstChartView({
    label, description, hideLabel, locale: locale ?? i18n.locale, i18n, formatValue, labels,
    exportable, exportFilename,
    items, maxDepth, size, hideTotal,
  }, id)
</script>

<ChartShapeFrame {...rest} {create} {onExport} />
