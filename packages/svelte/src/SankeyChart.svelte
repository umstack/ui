<script lang="ts">
  import { sankeyChartView } from '@umstack/core'
  import type { ChartZoomViewport } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import { useI18n } from './i18n.svelte.js'
  import type { SankeyChartProps } from './sankey-chart.js'
  import '@umstack/core/css/sankey-chart'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    zoomable, zoomOptions, exportable, exportFilename, onExport,
    links, nodes, height,
    ...rest
  }: SankeyChartProps = $props()
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string, width?: number, zoom?: ChartZoomViewport) => sankeyChartView({
    label, description, hideLabel, locale: locale ?? i18n.locale, i18n, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename,
    links, nodes, height,
  }, id, width, zoom)
</script>

<ChartShapeFrame {...rest} {create} {onExport} />
