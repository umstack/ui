<script lang="ts">
  import { ComparisonTableController } from '@umstack/core'
  import type { ComparisonTableOptions } from '@umstack/core'
  import type { ComparisonTableProps } from './comparison-table.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/comparison-table'

  let {
    columns, rows, label, differencesOnly, defaultDifferencesOnly, highlightedColumn,
    stickyHeader, hideToolbar, collapsibleGroups, labels, i18n, onDifferencesOnlyChange, onColumnAction, class: className, ...rest
  }: ComparisonTableProps = $props()

  let root: HTMLElement
  const options: ComparisonTableOptions = $derived({
    columns, rows, label, differencesOnly, defaultDifferencesOnly, highlightedColumn,
    stickyHeader, hideToolbar, collapsibleGroups, labels, i18n, onDifferencesOnlyChange, onColumnAction,
  })
  const view = useView(() => root, () => options, ComparisonTableController)
</script>

<section aria-label={label} {...rest} {...view.attributes} bind:this={root} class={['comparison-table', className]}><ViewContent nodes={view.children} /></section>
