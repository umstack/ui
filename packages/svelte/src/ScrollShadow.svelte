<script lang="ts">
  import '@umstack/core/css/scroll-shadow'
  import { scrollShadowState } from '@umstack/core'
  import type { Orientation, Size } from '@umstack/core/types'
  import type { Snippet } from 'svelte'
  import { onMount } from 'svelte'

  interface Props {
    size?: Size
    orientation?: Orientation
    hideScrollBar?: boolean
    children?: Snippet
  }

  let {
    size,
    orientation = 'vertical',
    hideScrollBar,
    children,
  }: Props = $props()

  let scrollState = $state<string | undefined>(undefined)
  let containerEl: HTMLDivElement | undefined

  function updateScroll() {
    const el = containerEl
    if (!el) return
    scrollState = scrollShadowState(el, orientation)
  }

  onMount(() => {
    updateScroll()
  })
</script>

<div
  bind:this={containerEl}
  class="scroll-shadow"
  data-size={size}
  data-orientation={orientation}
  data-scroll={scrollState}
  data-hide-scrollbar={hideScrollBar ? '' : undefined}
  onscroll={updateScroll}
>
  {#if children}{@render children()}{/if}
</div>
