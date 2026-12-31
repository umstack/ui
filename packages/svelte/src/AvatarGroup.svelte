<script lang="ts">
  import { AvatarGroupController } from '@umstack/core'
  import '@umstack/core/css/avatar'
  import type { Snippet } from 'svelte'
  import { useI18n } from './i18n.svelte.js'

  interface Props {
    max?: number
    children?: Snippet
  }

  let { max, children }: Props = $props()

  let root: HTMLElement | undefined = $state()
  let count: HTMLElement | undefined = $state()
  let controller: AvatarGroupController | undefined = $state.raw()
  const i18n = useI18n(() => root)

  $effect(() => {
    if (!root || !count) return
    const events = new AbortController()
    const group = new AvatarGroupController(root, count)
    group.connect(events.signal)
    controller = group
    return () => events.abort()
  })

  $effect(() => controller?.update({ max, i18n: i18n.current }))
</script>

<div bind:this={root} class="avatar-group">
  {#if children}{@render children()}{/if}
  <span bind:this={count} class="avatar avatar-count" role="img" hidden></span>
</div>
