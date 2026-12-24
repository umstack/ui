import { act, StrictMode, useState } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { carouselContract } from '../../core/test-support/carousel-contract.js'
import { Carousel, CarouselSlide } from '../src/carousel.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

carouselContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let current = initial
  const draw = () => runAct(async () => {
    const { slides, ...props } = current
    root.render(
      <StrictMode>
        <Carousel {...props}>
          {slides.map(slide => (
            <CarouselSlide key={slide.id} label={slide.label} thumbnail={slide.thumbnail}><button type="button">Open {slide.id}</button></CarouselSlide>
          ))}
        </Carousel>
      </StrictMode>,
    )
  })
  await draw()
  return {
    container,
    flush: () => runAct(async () => { await Promise.resolve() }),
    update: async next => {
      current = { ...current, ...next }
      await draw()
    },
    destroy: () => runAct(async () => { root.unmount() }),
  }
})

afterEach(() => document.body.replaceChildren())

it('hydrates server markup, forwards the ref and attributes, and follows owned state', async () => {
  const ref = vi.fn()
  function News() {
    const [index, setIndex] = useState(1)
    return (
      <Carousel label="News" index={index} onIndexChange={setIndex} slidesPerView={1} style={{ maxWidth: 400 }} id="news" ref={ref}>
        <CarouselSlide>A</CarouselSlide>
        <CarouselSlide className="wide">B</CarouselSlide>
        <CarouselSlide>C</CarouselSlide>
      </Carousel>
    )
  }
  const container = document.createElement('div')
  container.innerHTML = renderToString(<News />)
  // Without JavaScript the slides stay a plain scrolling list.
  expect([...container.querySelectorAll('button')].every(button => button.hidden)).toBe(true)
  document.body.append(container)
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  let root!: ReturnType<typeof hydrateRoot>
  await runAct(async () => { root = hydrateRoot(container, <News />) })
  expect(error).not.toHaveBeenCalled()
  error.mockRestore()
  const section = container.querySelector<HTMLElement>('#news')!
  expect(ref).toHaveBeenCalledWith(section)
  expect(section.style.maxWidth).toBe('400px')
  expect(section.style.getPropertyValue('--carousel-slides-per-view')).toBe('1')
  await runAct(async () => { container.querySelector<HTMLButtonElement>('.carousel-next')!.click() })
  expect(container.querySelector('.carousel-status')!.textContent).toBe('3 of 3')
  await runAct(async () => { root.unmount() })
})
