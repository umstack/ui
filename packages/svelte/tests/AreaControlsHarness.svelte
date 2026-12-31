<script lang="ts">
  import { untrack } from 'svelte'
  import { ContextMenu } from '../src/context-menu.js'
  import { HoverCard } from '../src/hover-card.js'
  import { Menubar } from '../src/menubar.js'
  import { RangeSlider } from '../src/range-slider.js'
  import { Splitter } from '../src/splitter.js'

  let { name, initial }: { name: 'ContextMenu' | 'HoverCard' | 'Menubar' | 'RangeSlider' | 'Splitter'; initial: object } = $props()
  let current: any = $state.raw(untrack(() => initial))
  export function update(next: object) { current = { ...current, ...next } }
</script>

{#if name === 'Splitter'}
  <Splitter {...current}>
    {#snippet start()}<a href="#files">Files</a>{/snippet}
    {#snippet end()}<p>Editor</p>{/snippet}
  </Splitter>
{:else if name === 'HoverCard'}
  <HoverCard {...current}><a href="#olena">Olena</a>{#snippet content()}<button type="button">Write</button>{/snippet}</HoverCard>
{:else if name === 'ContextMenu'}
  <ContextMenu {...current}><button type="button" data-row="7">Report</button><input aria-label="Note" /></ContextMenu>
{:else if name === 'Menubar'}
  <Menubar {...current} />
{:else}
  <RangeSlider {...current} />
{/if}
