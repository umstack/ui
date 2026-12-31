<script lang="ts">
  import { MenubarController } from '@umstack/core'
  import type { MenubarOptions } from '@umstack/core'
  import type { MenubarProps } from './menubar.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/menubar'

  let { items, label, labels, i18n, onAction, onOpenChange, class: className, ...rest }: MenubarProps = $props()

  let root: HTMLElement
  const options: MenubarOptions = $derived({ items, label, labels, i18n, onAction, onOpenChange })
  const view = useView(() => root, () => options, MenubarController)
</script>

<div {...rest} {...view.attributes} bind:this={root} class={['menubar', className]}><ViewContent nodes={view.children} /></div>
