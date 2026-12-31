<script lang="ts">
  import { MarkdownViewerController } from '@umstack/core'
  import type { MarkdownViewerOptions } from '@umstack/core'
  import type { MarkdownViewerProps } from './markdown-viewer.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/markdown-viewer'

  let {
    content, label, headingOffset, openLinksInNewTab, allowImages, allowMailto, allowTel, maxLength, labels, i18n,
    class: className, ...rest
  }: MarkdownViewerProps = $props()

  let root: HTMLElement
  const options: MarkdownViewerOptions = $derived({
    content, label, headingOffset, openLinksInNewTab, allowImages, allowMailto, allowTel, maxLength, labels, i18n,
  })
  const view = useView(() => root, () => options, MarkdownViewerController)
</script>

<article aria-label={label} {...rest} {...view.attributes} bind:this={root} class={['markdown-viewer', className]}><ViewContent nodes={view.children} /></article>
