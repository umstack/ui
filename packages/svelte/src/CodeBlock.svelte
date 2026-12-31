<script lang="ts">
  import { CodeBlockController } from '@umstack/core'
  import type { CodeBlockOptions } from '@umstack/core'
  import type { CodeBlockProps } from './code-block.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/code-block'

  let {
    code, language, title, label, showLineNumbers, startLine, markedLines, wrapLines, hideCopyButton, onCopy, labels, i18n,
    class: className, ...rest
  }: CodeBlockProps = $props()

  let root: HTMLElement
  const options: CodeBlockOptions = $derived({
    code, language, title, label, showLineNumbers, startLine, markedLines, wrapLines, hideCopyButton, onCopy, labels, i18n,
  })
  const view = useView(() => root, () => options, CodeBlockController)
</script>

<section aria-label={label} {...rest} {...view.attributes} bind:this={root} class={['code-block', className]}><ViewContent nodes={view.children} /></section>
