<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { PivotTableController } from '@umstack/core'
  import type { PivotTableOptions } from '@umstack/core'
  import type { PivotTableProps } from './pivot-table.js'
  import '@umstack/core/css/pivot-table'

  let {
    data, rows, columns, valueField, aggregator, defaultAggregator, customAggregator,
    sort, defaultSort, expandedKeys, defaultExpandedKeys, showRowTotals, showColumnTotals,
    showAggregatorControl, virtualized, rowHeight, maxHeight, formatValue, locale, selectableCells, label, labels,
    onAggregatorChange, onSortChange, onExpandedChange, onCellSelect, class: className, ...rest
  }: PivotTableProps = $props()

  let root: HTMLElement
  let controller: PivotTableController | undefined
  const options: PivotTableOptions = $derived({
    data, rows, columns, valueField, aggregator, defaultAggregator, customAggregator,
    sort, defaultSort, expandedKeys, defaultExpandedKeys, showRowTotals, showColumnTotals,
    showAggregatorControl, virtualized, rowHeight, maxHeight, formatValue, locale, selectableCells, label, labels,
    onAggregatorChange, onSortChange, onExpandedChange, onCellSelect,
  })

  // The first content, for server rendering. It stays the same, so later updates leave the elements to the controller.
  const server = untrack(() => new PivotTableController(null, () => options).server())

  onMount(() => {
    controller = new PivotTableController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => { options; untrack(() => controller?.sync()) })
</script>

<section {...server.attributes} aria-label={label} {...rest} bind:this={root} class={['pivot-table', className]}>{@html server.html}</section>
