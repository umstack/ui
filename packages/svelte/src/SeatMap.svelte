<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { SeatMapController } from '@umstack/core'
  import type { SeatMapOptions } from '@umstack/core'
  import type { SeatMapProps } from './seat-map.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/seat-map'

  let {
    items, zones, mode, label, stageLabel, selectionMode, selectedIds, defaultSelectedIds,
    maxSelected, name, required, disabled, readOnly, errorMessage, showLegend, showZoom, labels, i18n,
    onSelectionChange, onItemAction, class: className, ...rest
  }: SeatMapProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: SeatMapController | undefined
  const options: SeatMapOptions = $derived({
    items, zones, mode, label, stageLabel, selectionMode, selectedIds, defaultSelectedIds,
    maxSelected, name, required, disabled, readOnly, errorMessage, showLegend, showZoom, labels, i18n: i18n ?? contextI18n.current,
    onSelectionChange, onItemAction,
  })

  // The first content, for server rendering. It stays the same, so later updates leave the elements to the controller.
  const server = untrack(() => new SeatMapController(null, () => options).server())

  onMount(() => {
    controller = new SeatMapController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => { options; untrack(() => controller?.sync()) })
</script>

<section {...server.attributes} aria-label={label} {...rest} bind:this={root} class={['seat-map', className]}>{@html server.html}</section>
