<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ReactionBarController, type ReactionBarOptions } from '@umstack/core'
  import type { ReactionBarProps } from './reaction-bar.js'
  import '@umstack/core/css/reaction-bar'

  let {
    reactions, defaultReactions, availableReactions, allowAdd, disabled, size, locale,
    labels, onToggle, onAdd, onReactionsChange, class: className, ...rest
  }: ReactionBarProps = $props()

  let root: HTMLDivElement
  let controller: ReactionBarController | undefined
  const options: ReactionBarOptions = $derived({
    reactions, defaultReactions, availableReactions, allowAdd, disabled, size, locale,
    labels, onToggle, onAdd, onReactionsChange,
  })

  onMount(() => {
    controller = new ReactionBarController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })

  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<div
  {...rest}
  bind:this={root}
  class={['reaction-bar', className]}
  role="group"
  aria-label={labels?.groupLabel ?? 'Reactions'}
></div>
