<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ExpandableTextController, expandableTextView } from '@umstack/core'
  import type { ExpandableTextOptions } from '@umstack/core'
  import type { ExpandableTextProps } from './expandable-text.js'
  import ViewContent from './ViewContent.svelte'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/expandable-text'

  let {
    text, lines, maxChars, expanded, defaultExpanded, onExpandedChange, label, labels, i18n,
    class: className, ...rest
  }: ExpandableTextProps = $props()

  let root: HTMLDivElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: ExpandableTextController | undefined
  const options: ExpandableTextOptions = $derived({
    text, lines, maxChars, expanded, defaultExpanded, onExpandedChange, label, labels, i18n: i18n ?? contextI18n.current,
  })
  const id = $props.id()
  const view = untrack(() => expandableTextView(options, id))

  onMount(() => {
    controller = new ExpandableTextController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<div {...rest} {...view.attributes} bind:this={root} class={['expandable-text', className]}><ViewContent nodes={view.children} /></div>
