<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { MarkdownViewerController } from '@umstack/core'
  import type { MarkdownViewerOptions } from '@umstack/core'
  import type { MarkdownViewerProps } from './markdown-viewer.js'
  import '@umstack/core/css/markdown-viewer'

  let {
    content, label, headingOffset, openLinksInNewTab, allowImages, allowMailto, allowTel, maxLength, labels,
    class: className, ...rest
  }: MarkdownViewerProps = $props()

  let root: HTMLElement
  let controller: MarkdownViewerController | undefined
  const options: MarkdownViewerOptions = $derived({
    content, label, headingOffset, openLinksInNewTab, allowImages, allowMailto, allowTel, maxLength, labels,
  })

  onMount(() => {
    controller = new MarkdownViewerController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<article aria-label={label} {...rest} bind:this={root} class={['markdown-viewer', className]}></article>
