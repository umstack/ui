<script lang="ts">
  import { radarChartView } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import { useI18n } from './i18n.svelte.js'
  import type { RadarChartProps } from './radar-chart.js'
  import '@umstack/core/css/radar-chart'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    exportable, exportFilename, onExport,
    categories, series, min, max, hideArea, height,
    ...rest
  }: RadarChartProps = $props()
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string, width?: number) => radarChartView({
    label, description, hideLabel, locale: locale ?? i18n.locale, i18n, formatValue, labels,
    exportable, exportFilename,
    categories, series, min, max, hideArea, height,
  }, id, width)
</script>

<ChartShapeFrame {...rest} {create} {onExport} />
