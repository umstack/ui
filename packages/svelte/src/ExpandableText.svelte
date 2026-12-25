<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ExpandableTextController } from '@umstack/core'
  import type { ExpandableTextOptions } from '@umstack/core'
  import type { ExpandableTextProps } from './expandable-text.js'
  import '@umstack/core/css/expandable-text'

  let {
    text, lines, maxChars, expanded, defaultExpanded, onExpandedChange, label, labels,
    class: className, ...rest
  }: ExpandableTextProps = $props()

  let root: HTMLDivElement
  let controller: ExpandableTextController | undefined
  const options: ExpandableTextOptions = $derived({
    text, lines, maxChars, expanded, defaultExpanded, onExpandedChange, label, labels,
  })

  onMount(() => {
    controller = new ExpandableTextController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<div {...rest} bind:this={root} class={['expandable-text', className]}></div>
