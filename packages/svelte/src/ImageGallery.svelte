<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ImageGalleryController } from '@umstack/core'
  import type { ImageGalleryOptions } from '@umstack/core'
  import type { ImageGalleryProps } from './image-gallery.js'
  import '@umstack/core/css/image-gallery'

  let {
    items, label, columns, index, defaultIndex, open, defaultOpen, loop, zoomable, onIndexChange, onOpenChange, labels,
    class: className, ...rest
  }: ImageGalleryProps = $props()

  let root: HTMLElement
  let controller: ImageGalleryController | undefined
  const options: ImageGalleryOptions = $derived({
    items, label, columns, index, defaultIndex, open, defaultOpen, loop, zoomable, onIndexChange, onOpenChange, labels,
  })

  onMount(() => {
    controller = new ImageGalleryController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section aria-label={label} {...rest} bind:this={root} class={['image-gallery', className]}></section>
