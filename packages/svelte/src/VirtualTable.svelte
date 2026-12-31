<script lang="ts">
  import { VirtualTableController } from '@umstack/core'
  import type { VirtualTableOptions } from '@umstack/core'
  import type { VirtualTableProps } from './virtual-table.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/virtual-table'

  let {
    columns, rows, rowCount, rowKey, rowHeight, maxHeight, sort, defaultSort, manualSort, selectionMode,
    selectedKeys, defaultSelectedKeys, disabledKeys, stickyFirstColumn, striped, compact, loading,
    rowActions, locale, label, labels, i18n, onSortChange, onSelectionChange, onRowAction, onRangeChange,
    class: className, ...rest
  }: VirtualTableProps = $props()

  let root: HTMLElement
  const options: VirtualTableOptions = $derived({
    columns, rows, rowCount, rowKey, rowHeight, maxHeight, sort, defaultSort, manualSort, selectionMode,
    selectedKeys, defaultSelectedKeys, disabledKeys, stickyFirstColumn, striped, compact, loading,
    rowActions, locale, label, labels, i18n, onSortChange, onSelectionChange, onRowAction, onRangeChange,
  })
  const view = useView(() => root, () => options, VirtualTableController)
</script>

<section aria-label={label} {...rest} {...view.attributes} bind:this={root} class={['table-root virtual-table', className]}><ViewContent nodes={view.children} /></section>
