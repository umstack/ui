import { createRoot } from '@remix-run/component'
import { carouselContract } from '../../../core/test-support/carousel-contract.js'
import { Carousel, CarouselSlide } from '../carousel.js'

carouselContract('Remix', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let current = initial
  const draw = () => {
    const { slides, ...props } = current
    root.render(
      <Carousel {...props}>
        {slides.map(slide => (
          <CarouselSlide key={slide.id} label={slide.label} thumbnail={slide.thumbnail}><button type="button">Open {slide.id}</button></CarouselSlide>
        ))}
      </Carousel>,
    )
    root.flush()
  }
  const flush = async () => { await Promise.resolve(); root.flush(); await Promise.resolve() }
  draw()
  return {
    container,
    flush,
    destroy: () => root.dispose(),
    async update(next) {
      current = { ...current, ...next }
      draw()
      await flush()
    },
  }
})
