<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { DiffViewerController } from '@umstack/core'
  import type { DiffViewerOptions } from '@umstack/core'
  import type { DiffViewerProps } from './diff-viewer.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/diff-viewer'

  let {
    oldText, newText, label, view, defaultView, onViewChange, onCompare, context, maxLength, hideViewSwitch, textLang, labels, locale, i18n: propsI18n,
    class: className, ...rest
  }: DiffViewerProps = $props()

  let root: HTMLElement
  let controller: DiffViewerController | undefined
  const contextI18n = useI18n(() => root)
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  const options: DiffViewerOptions = $derived({
    oldText, newText, label, view, defaultView, onViewChange, onCompare, context, maxLength, hideViewSwitch, textLang, labels,
    locale: locale ?? resolvedI18n.locale, i18n: resolvedI18n,
  })

  onMount(() => {
    controller = new DiffViewerController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<!-- The controller fills the element. -->
<section aria-label={label} {...rest} bind:this={root} class={['diff-viewer', className]}></section>
