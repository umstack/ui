<script lang="ts">
  import { treemapView } from '@umstack/core'
  import type { ChartZoomViewport } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import type { TreemapProps } from './treemap.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/treemap'

  let {
    label, description, hideLabel, locale, formatValue, labels, i18n: propsI18n,
    zoomable, zoomOptions, exportable, exportFilename, onExport,
    items, height,
    ...rest
  }: TreemapProps = $props()
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const create = (id: string, width?: number, zoom?: ChartZoomViewport) => treemapView({
    label, description, hideLabel, locale, formatValue, labels, i18n,
    zoomable, zoomOptions, exportable, exportFilename,
    items, height,
  }, id, width, zoom)
</script>

<ChartShapeFrame {...rest} {create} {onExport} />
