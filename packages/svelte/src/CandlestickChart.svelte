<script lang="ts">
  import { candlestickChartView } from '@umstack/core'
  import type { ChartZoomViewport } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import { useI18n } from './i18n.svelte.js'
  import type { CandlestickChartProps } from './candlestick-chart.js'
  import '@umstack/core/css/candlestick-chart'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    zoomable, zoomOptions, exportable, exportFilename, onExport,
    items, risingColor, fallingColor, min, max, height,
    ...rest
  }: CandlestickChartProps = $props()
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string, width?: number, zoom?: ChartZoomViewport) => candlestickChartView({
    label, description, hideLabel, locale: locale ?? i18n.locale, i18n, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename,
    items, risingColor, fallingColor, min, max, height,
  }, id, width, zoom)
</script>

<ChartShapeFrame {...rest} {create} {onExport} />
