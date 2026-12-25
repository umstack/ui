<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { JsonViewerController, jsonViewerView } from '@umstack/core'
  import type { JsonViewerOptions } from '@umstack/core'
  import type { JsonViewerProps } from './json-viewer.js'
  import ViewContent from './ViewContent.svelte'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/json-viewer'

  let {
    value, source, label, defaultExpandDepth, expandedPaths, defaultExpandedPaths,
    onExpandedPathsChange, searchable, copyable, rootName, sortKeys, maxNodes, onCopy, labels, i18n,
    class: className, ...rest
  }: JsonViewerProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: JsonViewerController | undefined
  const options: JsonViewerOptions = $derived({
    value, source, label, defaultExpandDepth, expandedPaths, defaultExpandedPaths,
    onExpandedPathsChange, searchable, copyable, rootName, sortKeys, maxNodes, onCopy, labels, i18n: i18n ?? contextI18n.current,
  })
  const view = untrack(() => jsonViewerView(options))

  onMount(() => {
    controller = new JsonViewerController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section aria-label={label} {...rest} {...view.attributes} bind:this={root} class={['json-viewer', className]}><ViewContent nodes={view.children} /></section>
