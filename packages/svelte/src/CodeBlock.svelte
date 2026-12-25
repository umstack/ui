<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { CodeBlockController } from '@umstack/core'
  import type { CodeBlockOptions } from '@umstack/core'
  import type { CodeBlockProps } from './code-block.js'
  import '@umstack/core/css/code-block'

  let {
    code, language, title, label, showLineNumbers, startLine, markedLines, wrapLines, hideCopyButton, onCopy, labels,
    class: className, ...rest
  }: CodeBlockProps = $props()

  let root: HTMLElement
  let controller: CodeBlockController | undefined
  const options: CodeBlockOptions = $derived({
    code, language, title, label, showLineNumbers, startLine, markedLines, wrapLines, hideCopyButton, onCopy, labels,
  })

  onMount(() => {
    controller = new CodeBlockController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section aria-label={label} {...rest} bind:this={root} class={['code-block', className]}></section>
