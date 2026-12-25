<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ComparisonTableController } from '@umstack/core'
  import type { ComparisonTableOptions } from '@umstack/core'
  import type { ComparisonTableProps } from './comparison-table.js'
  import '@umstack/core/css/comparison-table'

  let {
    columns, rows, label, differencesOnly, defaultDifferencesOnly, highlightedColumn,
    stickyHeader, hideToolbar, collapsibleGroups, labels, onDifferencesOnlyChange, onColumnAction, class: className, ...rest
  }: ComparisonTableProps = $props()

  let root: HTMLElement
  let controller: ComparisonTableController | undefined
  const options: ComparisonTableOptions = $derived({
    columns, rows, label, differencesOnly, defaultDifferencesOnly, highlightedColumn,
    stickyHeader, hideToolbar, collapsibleGroups, labels, onDifferencesOnlyChange, onColumnAction,
  })

  onMount(() => {
    controller = new ComparisonTableController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => { options; untrack(() => controller?.sync()) })
</script>

<section aria-label={label} {...rest} bind:this={root} class={['comparison-table', className]}></section>
