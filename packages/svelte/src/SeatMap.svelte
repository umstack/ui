<script lang="ts">
  import { SeatMapController } from '@umstack/core'
  import type { SeatMapOptions } from '@umstack/core'
  import type { SeatMapProps } from './seat-map.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/seat-map'

  let {
    items, zones, mode, label, stageLabel, selectionMode, selectedIds, defaultSelectedIds,
    maxSelected, name, required, disabled, readOnly, errorMessage, showLegend, showZoom, labels, i18n,
    onSelectionChange, onItemAction, class: className, ...rest
  }: SeatMapProps = $props()

  let root: HTMLElement
  const options: SeatMapOptions = $derived({
    items, zones, mode, label, stageLabel, selectionMode, selectedIds, defaultSelectedIds,
    maxSelected, name, required, disabled, readOnly, errorMessage, showLegend, showZoom, labels, i18n,
    onSelectionChange, onItemAction,
  })
  const view = useView(() => root, () => options, SeatMapController)
</script>

<section aria-label={label} {...rest} {...view.attributes} bind:this={root} class={['seat-map', className]}><ViewContent nodes={view.children} /></section>
