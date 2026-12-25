<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { CodeBlockController, codeBlockView } from '@umstack/core'
  import type { CodeBlockOptions } from '@umstack/core'
  import type { CodeBlockProps } from './code-block.js'
  import ViewContent from './ViewContent.svelte'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/code-block'

  let {
    code, language, title, label, showLineNumbers, startLine, markedLines, wrapLines, hideCopyButton, onCopy, labels, i18n,
    class: className, ...rest
  }: CodeBlockProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: CodeBlockController | undefined
  const options: CodeBlockOptions = $derived({
    code, language, title, label, showLineNumbers, startLine, markedLines, wrapLines, hideCopyButton, onCopy, labels, i18n: i18n ?? contextI18n.current,
  })
  const view = untrack(() => codeBlockView(options))

  onMount(() => {
    controller = new CodeBlockController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section aria-label={label} {...rest} {...view.attributes} bind:this={root} class={['code-block', className]}><ViewContent nodes={view.children} /></section>
