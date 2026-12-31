<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import {
    CarouselController,
    carouselLabels,
    carouselNextIcon,
    carouselPauseIcon,
    carouselPlayIcon,
    carouselPreviousIcon,
    carouselStyle,
  } from '@umstack/core'
  import type { CarouselOptions } from '@umstack/core'
  import type { CarouselProps } from './carousel.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/carousel'

  let {
    index, defaultIndex, onIndexChange, label, slidesPerView, slidesPerMove, loop, orientation, mouseDrag, autoplay, autoplayInterval,
    hideControls, hideIndicators, disableAnimation, labels, i18n: propsI18n, class: className, style, children, ...rest
  }: CarouselProps = $props()

  let root: HTMLElement
  let controller: CarouselController | undefined
  const contextI18n = useI18n(() => root)
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  const options: CarouselOptions = $derived({
    index, defaultIndex, onIndexChange, label, slidesPerView, slidesPerMove, loop, orientation, mouseDrag, autoplay, autoplayInterval,
    hideControls, hideIndicators, disableAnimation, labels, i18n: resolvedI18n,
  })
  const slides = $derived(carouselStyle({ slidesPerView })['--carousel-slides-per-view'])

  const names = $derived(carouselLabels(labels, resolvedI18n))

  onMount(() => {
    controller = new CarouselController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options; className; style
    untrack(() => controller?.sync())
  })
</script>

<section
  {...rest}
  bind:this={root}
  class={['carousel', className]}
  {style}
  style:--carousel-slides-per-view={slides}
  aria-label={label}
  data-orientation={orientation}
  data-disable-animation={disableAnimation ? '' : undefined}
>
  {#if autoplay}
    <button type="button" class="carousel-rotation" hidden aria-label={names.start}>
      <svg class="carousel-play" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d={carouselPlayIcon} /></svg>
      <svg class="carousel-pause" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d={carouselPauseIcon} /></svg>
    </button>
  {/if}
  {#if !hideControls}
    <button type="button" class="carousel-previous" hidden aria-label={names.previous}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d={carouselPreviousIcon} /></svg>
    </button>
    <button type="button" class="carousel-next" hidden aria-label={names.next}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d={carouselNextIcon} /></svg>
    </button>
  {/if}
  <div class="carousel-viewport" role="group">{@render children?.()}</div>
  {#if !hideIndicators}<div class="carousel-indicators" role="group" hidden></div>{/if}
  <div class="carousel-status" aria-live="polite" aria-atomic="true"></div>
</section>
