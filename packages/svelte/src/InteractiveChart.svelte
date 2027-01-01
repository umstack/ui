<script lang="ts">
  import { interactiveChartView } from '@umstack/core'
  import type { ChartZoomViewport } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import type { InteractiveChartProps } from './interactive-chart.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/interactive-chart'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    zoomable, zoomOptions, exportable, exportFilename, onExport,
    type, categories, series, items, layout, stacked, size, hideTotal, height, barLayout, zeroBaseline, secondaryZeroBaseline,
    primaryAxisLabel, secondaryAxisLabel, formatSecondaryValue, min, max, secondaryMin, secondaryMax,
    targets, ranges, comparison, hideLegend,
    ...rest
  }: InteractiveChartProps = $props()
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string, width?: number, zoom?: ChartZoomViewport) => interactiveChartView({
    label, description, hideLabel, locale, formatValue, labels, i18n,
    zoomable, zoomOptions, exportable, exportFilename,
    type, categories, series, items, layout, stacked, size, hideTotal, height, barLayout, zeroBaseline, secondaryZeroBaseline,
    primaryAxisLabel, secondaryAxisLabel, formatSecondaryValue, min, max, secondaryMin, secondaryMax,
    targets, ranges, comparison, hideLegend,
  }, id, width, zoom)
</script>

<ChartShapeFrame {...rest} {create} {onExport} />
