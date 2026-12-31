<script lang="ts">
  import { ContextMenuController } from '@umstack/core'
  import type { ContextMenuOptions } from '@umstack/core'
  import type { ContextMenuProps } from './context-menu.js'
  import { useView } from './use-view.svelte.js'
  import '@umstack/core/css/context-menu'

  let {
    items, label, disabled, labels, i18n, onAction, onOpenChange,
    children, class: className, ...rest
  }: ContextMenuProps = $props()

  let root: HTMLElement
  const options: ContextMenuOptions = $derived({
    items, label, disabled, labels, i18n, onAction, onOpenChange,
  })
  const view = useView(() => root, () => options, ContextMenuController)
</script>

<div {...view.attributes} {...rest} bind:this={root} class={['context-menu', className]}>
  {@render children?.()}
  <div class="dropdown context-menu-popup" popover="manual"></div>
</div>
