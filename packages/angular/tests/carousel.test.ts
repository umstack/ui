import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { carouselContract } from '../../core/test-support/carousel-contract.js'
import type { CarouselTestProps } from '../../core/test-support/carousel-contract.js'
import { UmCarousel, UmCarouselSlide } from '../dist/carousel.js'

class CarouselHost {
  readonly props = signal<CarouselTestProps>({ label: '', slides: [] })
  onIndexChange(index: number): void {
    this.props().onIndexChange?.(index)
  }
}

Component({
  standalone: true,
  imports: [UmCarousel, UmCarouselSlide],
  template: `
    <um-carousel
      [label]="props().label"
      [index]="props().index"
      [defaultIndex]="props().defaultIndex"
      [slidesPerView]="props().slidesPerView"
      [slidesPerMove]="props().slidesPerMove"
      [loop]="props().loop"
      [orientation]="props().orientation"
      [mouseDrag]="props().mouseDrag"
      [autoplay]="props().autoplay"
      [autoplayInterval]="props().autoplayInterval"
      [hideControls]="props().hideControls"
      [hideIndicators]="props().hideIndicators"
      [disableAnimation]="props().disableAnimation"
      [labels]="props().labels"
      (indexChange)="onIndexChange($event)"
    >
      @for (slide of props().slides; track slide.id) {
        <um-carousel-slide [label]="slide.label" [thumbnail]="slide.thumbnail"><button type="button">Open {{ slide.id }}</button></um-carousel-slide>
      }
    </um-carousel>
  `,
})(CarouselHost)

carouselContract('Angular', async (initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const container = document.createElement('div')
  document.body.append(container)
  const ref = createComponent(CarouselHost, { environmentInjector: app.injector, hostElement: container })
  ref.instance.props.set(initial)
  app.attachView(ref.hostView)
  const flush = async () => {
    app.tick()
    await Promise.resolve()
    app.tick()
  }
  await flush()
  return {
    container,
    flush,
    async update(next) {
      ref.instance.props.update((current) => ({ ...current, ...next }))
      await flush()
    },
    destroy() {
      ref.destroy()
      app.destroy()
    },
  }
})
