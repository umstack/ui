<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { OrgChartController } from '@umstack/core'
  import type { OrgChartOptions } from '@umstack/core'
  import type { OrgChartProps } from './org-chart.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/org-chart'

  let {
    items, label, orientation, selectionMode, selectedKeys, defaultSelectedKeys,
    expandedKeys, defaultExpandedKeys, searchable, hideToolbar, disabled, labels, i18n,
    onSelectionChange, onExpandedChange, onAction, class: className, ...rest
  }: OrgChartProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: OrgChartController | undefined
  const options: OrgChartOptions = $derived({
    items, label, orientation, selectionMode, selectedKeys, defaultSelectedKeys,
    expandedKeys, defaultExpandedKeys, searchable, hideToolbar, disabled, labels, i18n: i18n ?? contextI18n.current,
    onSelectionChange, onExpandedChange, onAction,
  })

  // The first content, for server rendering. It stays the same, so later updates leave the elements to the controller.
  const server = untrack(() => new OrgChartController(null, () => options).server())

  onMount(() => {
    controller = new OrgChartController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => { options; untrack(() => controller?.sync()) })
</script>

<section {...server.attributes} aria-label={label} {...rest} bind:this={root} class={['org-chart', className]}>{@html server.html}</section>
