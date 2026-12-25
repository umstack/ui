import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import {
  CarouselController,
  carouselNextIcon,
  carouselPauseIcon,
  carouselPlayIcon,
  carouselPreviousIcon,
  carouselStyle,
  cls,
} from '@umstack/core'
import type { CarouselOptions, CarouselSlideOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/carousel'

export type { CarouselLabels } from '@umstack/core'

export interface CarouselProps extends CarouselOptions {
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLElement>
}

export function Carousel(handle: Handle<CarouselProps>) {
  let rootNode: HTMLElement | undefined
  let controller: CarouselController | undefined
  const contextI18n = useI18n(handle, () => rootNode)
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    rootNode = node
    const current = controller = new CarouselController(node, () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() }))
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined; rootNode = undefined }, { once: true })
  })

  return () => {
    const props = handle.props
    handle.queueTask(() => controller?.sync())
    return (
      <section
        class={cls('carousel', props.class)}
        style={carouselStyle(props)}
        aria-label={props.label}
        data-orientation={props.orientation}
        data-disable-animation={props.disableAnimation ? '' : undefined}
        mix={[bind, props.mix]}
      >
        {props.autoplay && (
          <button type="button" class="carousel-rotation" hidden>
            <svg class="carousel-play" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d={carouselPlayIcon} /></svg>
            <svg class="carousel-pause" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d={carouselPauseIcon} /></svg>
          </button>
        )}
        {!props.hideControls && (
          <button type="button" class="carousel-previous" hidden>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d={carouselPreviousIcon} /></svg>
          </button>
        )}
        {!props.hideControls && (
          <button type="button" class="carousel-next" hidden>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d={carouselNextIcon} /></svg>
          </button>
        )}
        <div class="carousel-viewport" role="group">{props.children}</div>
        {!props.hideIndicators && <div class="carousel-indicators" role="group" hidden />}
        <div class="carousel-status" aria-live="polite" aria-atomic="true" />
      </section>
    )
  }
}

export interface CarouselSlideProps extends CarouselSlideOptions {
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLDivElement>
}

export function CarouselSlide(handle: Handle<CarouselSlideProps>) {
  return () => {
    const props = handle.props
    return (
      <div class={cls('carousel-slide', props.class)} role="group" data-label={props.label} data-thumbnail={props.thumbnail} mix={props.mix}>
        {props.children}
      </div>
    )
  }
}
