import { createApp, h, nextTick, ref, shallowReactive } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import { carouselContract } from '../../core/test-support/carousel-contract.js'
import { Carousel, CarouselSlide } from '../src/carousel.js'

carouselContract('Vue', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive({ ...initial })
  const app = createApp({
    render() {
      const { slides, ...props } = state
      return h(Carousel, props, () => slides.map(slide =>
        h(CarouselSlide, { key: slide.id, label: slide.label, thumbnail: slide.thumbnail }, () => h('button', { type: 'button' }, `Open ${slide.id}`))))
    },
  })
  app.mount(container)
  const flush = async () => { await nextTick(); await nextTick() }
  await flush()
  return {
    container,
    flush,
    destroy: () => app.unmount(),
    async update(next) {
      Object.assign(state, next)
      await flush()
    },
  }
})

afterEach(() => document.body.replaceChildren())

it('supports v-model:index and forwards attributes to the region', async () => {
  const index = ref(0)
  const changed = vi.fn()
  const container = document.createElement('div')
  document.body.append(container)
  const app = createApp({
    render: () => h(Carousel, {
      label: 'News', class: 'wide', id: 'news', index: index.value,
      'onUpdate:index': (next: number) => { index.value = next }, onIndexChange: changed,
    }, () => ['A', 'B'].map(text => h(CarouselSlide, null, () => text))),
  })
  app.mount(container)
  await nextTick()
  container.querySelector<HTMLButtonElement>('.carousel-next')!.click()
  await nextTick()
  expect(index.value).toBe(1)
  expect(changed).toHaveBeenCalledExactlyOnceWith(1)
  expect(container.querySelector('#news')!.className).toBe('carousel wide')
  expect(container.querySelector('.carousel-status')!.textContent).toBe('2 of 2')
  app.unmount()
})
