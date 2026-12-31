<script lang="ts">
  import { HoverCardController } from '@umstack/core'
  import type { HoverCardOptions } from '@umstack/core'
  import type { HoverCardProps } from './hover-card.js'
  import { useView } from './use-view.svelte.js'
  import '@umstack/core/css/hover-card'

  let {
    open, defaultOpen, placement, openDelay, closeDelay, disabled, label, labels, i18n, onOpenChange,
    children, content, class: className, ...rest
  }: HoverCardProps = $props()

  let root: HTMLElement
  const options: HoverCardOptions = $derived({
    open, defaultOpen, placement, openDelay, closeDelay, disabled, label, labels, i18n, onOpenChange,
  })
  const view = useView(() => root, () => options, HoverCardController)
</script>

<span {...view.attributes} {...rest} bind:this={root} class={['hover-card', className]}>
  <span class="hover-card-trigger">{@render children?.()}</span>
  <span class="hover-card-panel" popover="manual">{@render content?.()}</span>
</span>
