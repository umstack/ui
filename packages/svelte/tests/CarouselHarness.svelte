<script lang="ts">
  import { untrack } from 'svelte'
  import { Carousel, CarouselSlide } from '../src/carousel.js'
  import type { CarouselTestProps } from '../../core/test-support/carousel-contract.js'
  let { initial }: { initial: CarouselTestProps } = $props()
  let current: CarouselTestProps = $state.raw(untrack(() => initial))
  const { slides, ...options } = $derived(current)
  export function update(next: Partial<CarouselTestProps>) { current = { ...current, ...next } }
</script>

<Carousel {...options}>
  {#each slides as slide (slide.id)}
    <CarouselSlide label={slide.label} thumbnail={slide.thumbnail}><button type="button">Open {slide.id}</button></CarouselSlide>
  {/each}
</Carousel>
