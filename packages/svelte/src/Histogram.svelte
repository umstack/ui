<script lang="ts">
  import { histogramView } from '@umstack/core'
  import type { ChartZoomViewport } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import type { HistogramProps } from './histogram.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/histogram'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    zoomable, zoomOptions, exportable, exportFilename, onExport,
    values, bins, binEdges, min, max, density, color, height,
    ...rest
  }: HistogramProps = $props()
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string, width?: number, zoom?: ChartZoomViewport) => histogramView({
    label, description, hideLabel, locale, formatValue, labels, i18n,
    zoomable, zoomOptions, exportable, exportFilename,
    values, bins, binEdges, min, max, density, color, height,
  }, id, width, zoom)
</script>

<ChartShapeFrame {...rest} {create} {onExport} />
