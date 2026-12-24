import { createSignal, flush as flushSolid, For } from 'solid-js'
import { render } from '@solidjs/web'
import { carouselContract } from '../../core/test-support/carousel-contract.js'
import { Carousel, CarouselSlide } from '../src/carousel.js'


carouselContract('Solid', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const { slides: initialSlides, ...initialProps } = initial
  const [props, setProps] = createSignal(initialProps)
  const [slides, setSlides] = createSignal(initialSlides)
  const destroy = render(() => (
    <Carousel {...props()}>
      <For each={slides()} keyed={slide => slide.id}>
        {slide => <CarouselSlide label={slide().label} thumbnail={slide().thumbnail}><button type="button">Open {slide().id}</button></CarouselSlide>}
      </For>
    </Carousel>
  ), container)
  const flush = async () => { flushSolid(); await Promise.resolve(); await Promise.resolve() }
  await flush()
  return {
    container,
    flush,
    destroy,
    async update({ slides: nextSlides, ...next }) {
      if (nextSlides) setSlides(nextSlides)
      setProps(previous => ({ ...previous, ...next }))
      await flush()
    },
  }
})
