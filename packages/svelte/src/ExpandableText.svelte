<script lang="ts">
  import { ExpandableTextController, expandableTextView } from '@umstack/core'
  import type { ExpandableTextOptions } from '@umstack/core'
  import type { ExpandableTextProps } from './expandable-text.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/expandable-text'

  let {
    text, lines, maxChars, expanded, defaultExpanded, onExpandedChange, label, labels, i18n,
    class: className, ...rest
  }: ExpandableTextProps = $props()

  let root: HTMLDivElement
  const options: ExpandableTextOptions = $derived({
    text, lines, maxChars, expanded, defaultExpanded, onExpandedChange, label, labels, i18n,
  })
  const id = $props.id()
  const view = useView(() => root, () => options, ExpandableTextController, options => expandableTextView(options, id))
</script>

<div {...rest} {...view.attributes} bind:this={root} class={['expandable-text', className]}><ViewContent nodes={view.children} /></div>
