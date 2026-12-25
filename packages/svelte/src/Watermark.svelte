<script lang="ts">
  import { buildWatermarkTile, observeWatermarkProtection } from '@umstack/core'
  import type { WatermarkProps } from './watermark.js'
  import '@umstack/core/css/watermark'

  let {
    text, rotate, gap, offset, fontSize, fontWeight, fontFamily, color, opacity,
    zIndex, fullPage, protect, children, class: className, ...rest
  }: WatermarkProps = $props()

  let host: HTMLDivElement
  let overlay = $state<HTMLDivElement | null>(null)
  let version = $state(0)

  const tile = $derived(buildWatermarkTile({
    text, rotate, gap, offset, fontSize, fontWeight, fontFamily, color, opacity, zIndex, fullPage, protect,
  }))

  const overlayStyle = $derived(
    Object.entries(tile.styleVars).map(([key, val]) => `${key}: ${val}`).join('; '),
  )

  $effect(() => {
    version
    if (!protect || tile.isEmpty || !host) return
    return observeWatermarkProtection(host, () => overlay, () => { version += 1 })
  })
</script>

<div {...rest} bind:this={host} class={['watermark', className]} data-full-page={fullPage ? '' : undefined}>
  <div class="watermark-content">{#if children}{@render children()}{/if}</div>
  {#if !tile.isEmpty}
    {#key version}
      <div bind:this={overlay} class="watermark-overlay" aria-hidden="true" style={overlayStyle}></div>
    {/key}
  {/if}
</div>
