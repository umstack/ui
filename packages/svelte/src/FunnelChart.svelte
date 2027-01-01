<script lang="ts">
  import { funnelChartView } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import type { FunnelChartProps } from './funnel-chart.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/funnel-chart'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    exportable, exportFilename, onExport,
    stages, height, showPercentages,
    ...rest
  }: FunnelChartProps = $props()
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string, width?: number) => funnelChartView({
    label, description, hideLabel, locale, formatValue, labels, i18n,
    exportable, exportFilename,
    stages, height, showPercentages,
  }, id, width)
</script>

<ChartShapeFrame {...rest} {create} {onExport} />
