<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ImageGalleryController, imageGalleryStyle, imageGalleryView } from '@umstack/core'
  import type { ImageGalleryOptions } from '@umstack/core'
  import type { ImageGalleryProps } from './image-gallery.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/image-gallery'

  let {
    items, label, columns, index, defaultIndex, open, defaultOpen, loop, zoomable, onIndexChange, onOpenChange, labels, i18n,
    class: className, ...rest
  }: ImageGalleryProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: ImageGalleryController | undefined
  const options: ImageGalleryOptions = $derived({
    items, label, columns, index, defaultIndex, open, defaultOpen, loop, zoomable, onIndexChange, onOpenChange, labels,
    i18n: i18n ?? contextI18n.current,
  })
  const view = $derived(imageGalleryView(options))
  // The first render only, also on the server. After that the controller owns everything inside the root.
  const initial = untrack(() => view)

  onMount(() => {
    controller = new ImageGalleryController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section
  aria-label={view.label}
  {...rest}
  bind:this={root}
  class={['image-gallery', className]}
  style:--image-gallery-columns={imageGalleryStyle(options)['--image-gallery-columns']}
>
  <!-- svelte-ignore a11y_no_redundant_roles (Safari drops the list role together with the bullets) -->
  <ul class="image-gallery-grid" role="list" hidden={initial.thumbs.length === 0}>
    {#each initial.thumbs as thumb}
      <li class="image-gallery-item">
        <button type="button" class="image-gallery-thumb" aria-label={thumb.name}>
          <img
            class="image-gallery-thumb-img"
            loading="lazy"
            decoding="async"
            src={thumb.src}
            alt={thumb.alt}
            width={thumb.width}
            height={thumb.height}
          />
          {#if thumb.caption}<span class="image-gallery-thumb-caption">{thumb.caption}</span>{/if}
        </button>
      </li>
    {/each}
  </ul>
  {#if initial.thumbs.length === 0}<p class="image-gallery-empty">{initial.empty}</p>{/if}
</section>
