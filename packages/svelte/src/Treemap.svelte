<script lang="ts">
  import { treemapView } from '@umstack/core'
  import type { ChartZoomViewport } from '@umstack/core'
  import ChartShapeFrame from './ChartShapeFrame.svelte'
  import type { TreemapProps } from './treemap.js'
  import '@umstack/core/css/treemap'

  let {
    label, description, hideLabel, locale, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename, onExport,
    items, height,
    ...rest
  }: TreemapProps = $props()
  const create = (id: string, width?: number, zoom?: ChartZoomViewport) => treemapView({
    label, description, hideLabel, locale, formatValue, labels,
    zoomable, zoomOptions, exportable, exportFilename,
    items, height,
  }, id, width, zoom)
</script>

<ChartShapeFrame {...rest} {create} {onExport} />
