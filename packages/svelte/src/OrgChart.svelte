<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { OrgChartController } from '@umstack/core'
  import type { OrgChartOptions } from '@umstack/core'
  import type { OrgChartProps } from './org-chart.js'
  import '@umstack/core/css/org-chart'

  let {
    items, label, orientation, selectionMode, selectedKeys, defaultSelectedKeys,
    expandedKeys, defaultExpandedKeys, searchable, hideToolbar, disabled, labels,
    onSelectionChange, onExpandedChange, onAction, class: className, ...rest
  }: OrgChartProps = $props()

  let root: HTMLElement
  let controller: OrgChartController | undefined
  const options: OrgChartOptions = $derived({
    items, label, orientation, selectionMode, selectedKeys, defaultSelectedKeys,
    expandedKeys, defaultExpandedKeys, searchable, hideToolbar, disabled, labels,
    onSelectionChange, onExpandedChange, onAction,
  })

  onMount(() => {
    controller = new OrgChartController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => { options; untrack(() => controller?.sync()) })
</script>

<section aria-label={label} {...rest} bind:this={root} class={['org-chart', className]}></section>
