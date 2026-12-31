<script lang="ts">
  import { OrgChartController } from '@umstack/core'
  import type { OrgChartOptions } from '@umstack/core'
  import type { OrgChartProps } from './org-chart.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/org-chart'

  let {
    items, label, orientation, selectionMode, selectedKeys, defaultSelectedKeys,
    expandedKeys, defaultExpandedKeys, searchable, hideToolbar, disabled, labels, i18n,
    onSelectionChange, onExpandedChange, onAction, class: className, ...rest
  }: OrgChartProps = $props()

  let root: HTMLElement
  const options: OrgChartOptions = $derived({
    items, label, orientation, selectionMode, selectedKeys, defaultSelectedKeys,
    expandedKeys, defaultExpandedKeys, searchable, hideToolbar, disabled, labels, i18n,
    onSelectionChange, onExpandedChange, onAction,
  })
  const view = useView(() => root, () => options, OrgChartController)
</script>

<section aria-label={label} {...rest} {...view.attributes} bind:this={root} class={['org-chart', className]}><ViewContent nodes={view.children} /></section>
