<script lang="ts">
  import { PivotTableController } from '@umstack/core'
  import type { PivotTableOptions } from '@umstack/core'
  import type { PivotTableProps } from './pivot-table.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/pivot-table'

  let {
    data, rows, columns, valueField, aggregator, defaultAggregator, customAggregator,
    sort, defaultSort, expandedKeys, defaultExpandedKeys, showRowTotals, showColumnTotals,
    showAggregatorControl, virtualized, rowHeight, maxHeight, formatValue, locale, selectableCells, label, labels, i18n,
    onAggregatorChange, onSortChange, onExpandedChange, onCellSelect, class: className, ...rest
  }: PivotTableProps = $props()

  let root: HTMLElement
  const options: PivotTableOptions = $derived({
    data, rows, columns, valueField, aggregator, defaultAggregator, customAggregator,
    sort, defaultSort, expandedKeys, defaultExpandedKeys, showRowTotals, showColumnTotals,
    showAggregatorControl, virtualized, rowHeight, maxHeight, formatValue, locale, selectableCells, label, labels, i18n,
    onAggregatorChange, onSortChange, onExpandedChange, onCellSelect,
  })
  const view = useView(() => root, () => options, PivotTableController)
</script>

<section aria-label={label} {...rest} {...view.attributes} bind:this={root} class={['pivot-table', className]}><ViewContent nodes={view.children} /></section>
