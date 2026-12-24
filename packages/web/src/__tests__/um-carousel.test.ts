import '../register.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { carouselContract } from '../../../core/test-support/carousel-contract.js'
import type { CarouselTestProps, CarouselTestSlide } from '../../../core/test-support/carousel-contract.js'
import type { UmCarousel } from '../elements/um-carousel.js'

function apply(element: UmCarousel, props: Partial<CarouselTestProps>) {
  const attributes = {
    label: 'label', index: 'index', defaultIndex: 'default-index', slidesPerView: 'slides-per-view', slidesPerMove: 'slides-per-move',
    loop: 'loop', orientation: 'orientation', mouseDrag: 'mouse-drag', autoplay: 'autoplay', autoplayInterval: 'autoplay-interval', hideControls: 'hide-controls',
    hideIndicators: 'hide-indicators', disableAnimation: 'disable-animation',
  } as const
  for (const [prop, attribute] of Object.entries(attributes) as [keyof typeof attributes, string][]) {
    if (!(prop in props)) continue
    const value = props[prop]
    if (value === undefined || value === false) element.removeAttribute(attribute)
    else element.setAttribute(attribute, value === true ? '' : String(value))
  }
  if ('labels' in props) element.labels = props.labels
}

function createSlide({ id, label, thumbnail }: CarouselTestSlide) {
  const slide = document.createElement('um-carousel-slide')
  slide.id = id
  if (label) slide.setAttribute('label', label)
  if (thumbnail) slide.setAttribute('thumbnail', thumbnail)
  slide.innerHTML = `<button type="button">Open ${id}</button>`
  return slide
}

carouselContract('Web', async initial => {
  const container = document.createElement('div')
  const element = document.createElement('um-carousel') as UmCarousel
  let current = initial
  element.addEventListener('um-change', event => current.onIndexChange?.((event as CustomEvent<{ index: number }>).detail.index))
  apply(element, initial)
  element.append(...initial.slides.map(createSlide))
  container.append(element)
  document.body.append(container)
  const flush = async () => { await Promise.resolve(); await Promise.resolve() }
  return {
    container,
    flush,
    destroy: () => container.remove(),
    async update(next) {
      current = { ...current, ...next }
      if (next.slides) {
        const existing = new Map([...element.querySelectorAll('um-carousel-slide')].map(slide => [slide.id, slide]))
        for (const [id, slide] of existing) if (!next.slides.some(entry => entry.id === id)) slide.remove()
        const viewport = element.querySelector('.carousel-viewport')!
        next.slides.forEach((entry, index) => {
          if (!existing.has(entry.id)) viewport.insertBefore(createSlide(entry), viewport.children[index] ?? null)
        })
      }
      apply(element, next)
      await flush()
    },
  }
})

describe('um-carousel element', () => {
  afterEach(() => document.body.replaceChildren())

  it('adopts parsed and later slides, and keeps its position when moved', async () => {
    document.body.innerHTML = `<main></main><um-carousel aria-labelledby="news" default-index="1">
      <um-carousel-slide label="Open day">A</um-carousel-slide><um-carousel-slide>B</um-carousel-slide></um-carousel>`
    const element = document.querySelector<UmCarousel>('um-carousel')!
    const changed = vi.fn()
    element.addEventListener('um-change', event => changed((event as CustomEvent).detail))
    element.append(document.createElement('um-carousel-slide'))
    await Promise.resolve()
    const names = () => [...element.querySelectorAll('.carousel-viewport > um-carousel-slide')].map(slide => slide.getAttribute('aria-label'))
    expect(element.querySelector('section')!.getAttribute('aria-labelledby')).toBe('news')
    expect(names()).toEqual(['Open day', '2 of 3', '3 of 3'])
    element.querySelector<HTMLButtonElement>('.carousel-next')!.click()
    document.querySelector('main')!.append(element)
    element.querySelector<HTMLButtonElement>('.carousel-previous')!.click()
    expect(changed.mock.calls).toEqual([[{ index: 2 }], [{ index: 1 }]])
    element.querySelector('um-carousel-slide')!.removeAttribute('label')
    await Promise.resolve()
    expect(names()[0]).toBe('1 of 3')
  })
})
