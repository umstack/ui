<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ComparisonTableController } from '@umstack/core'
  import type { ComparisonTableOptions } from '@umstack/core'
  import type { ComparisonTableProps } from './comparison-table.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/comparison-table'

  let {
    columns, rows, label, differencesOnly, defaultDifferencesOnly, highlightedColumn,
    stickyHeader, hideToolbar, collapsibleGroups, labels, i18n, onDifferencesOnlyChange, onColumnAction, class: className, ...rest
  }: ComparisonTableProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: ComparisonTableController | undefined
  const options: ComparisonTableOptions = $derived({
    columns, rows, label, differencesOnly, defaultDifferencesOnly, highlightedColumn,
    stickyHeader, hideToolbar, collapsibleGroups, labels, i18n: i18n ?? contextI18n.current, onDifferencesOnlyChange, onColumnAction,
  })

  // The first content, for server rendering. It stays the same, so later updates leave the elements to the controller.
  const server = untrack(() => new ComparisonTableController(null, () => options).server())

  onMount(() => {
    controller = new ComparisonTableController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => { options; untrack(() => controller?.sync()) })
</script>

<section {...server.attributes} aria-label={label} {...rest} bind:this={root} class={['comparison-table', className]}>{@html server.html}</section>
