import { createEffect, createMemo, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import {
  CarouselController,
  carouselNextIcon,
  carouselPauseIcon,
  carouselPlayIcon,
  carouselPreviousIcon,
  carouselStyle,
} from '@umstack/core'
import type { CarouselOptions, CarouselSlideOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/carousel'

export type { CarouselLabels } from '@umstack/core'

export interface CarouselProps extends CarouselOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof CarouselOptions | 'children' | 'style' | 'ref'> {
  ref?: (element: HTMLElement) => void
  style?: JSX.CSSProperties
  children?: JSX.Element
}

export function Carousel(props: CarouselProps) {
  const rest = omit(props, 'index', 'defaultIndex', 'onIndexChange', 'label', 'slidesPerView', 'slidesPerMove', 'loop', 'orientation', 'mouseDrag', 'autoplay',
    'autoplayInterval', 'hideControls', 'hideIndicators', 'disableAnimation', 'labels', 'i18n', 'class', 'style', 'ref', 'children')
  let root!: HTMLElement
  let controller: CarouselController | undefined
  const contextI18n = useI18n(() => root)
  const style = createMemo(() => ({ ...carouselStyle(props), ...props.style }))
  onSettled(() => {
    const current = controller = new CarouselController(root, () => ({
      index: props.index,
      defaultIndex: props.defaultIndex,
      onIndexChange: props.onIndexChange,
      label: props.label,
      slidesPerView: props.slidesPerView,
      slidesPerMove: props.slidesPerMove,
      loop: props.loop,
      orientation: props.orientation,
      mouseDrag: props.mouseDrag,
      autoplay: props.autoplay,
      autoplayInterval: props.autoplayInterval,
      hideControls: props.hideControls,
      hideIndicators: props.hideIndicators,
      disableAnimation: props.disableAnimation,
      labels: props.labels,
      i18n: props.i18n ?? contextI18n(),
    }))
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.index, props.slidesPerView, props.slidesPerMove, props.loop, props.orientation, props.mouseDrag, props.autoplay, props.autoplayInterval,
      props.hideControls, props.hideIndicators, props.labels, props.i18n, contextI18n(), props.class, props.style],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['carousel', props.class]}
      style={style()}
      aria-label={props.label}
      data-orientation={props.orientation}
      data-disable-animation={props.disableAnimation ? '' : undefined}
    >
      <Show when={props.autoplay}>
        <button type="button" class="carousel-rotation" hidden>
          <svg class="carousel-play" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d={carouselPlayIcon} /></svg>
          <svg class="carousel-pause" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d={carouselPauseIcon} /></svg>
        </button>
      </Show>
      <Show when={!props.hideControls}>
        <button type="button" class="carousel-previous" hidden>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d={carouselPreviousIcon} /></svg>
        </button>
        <button type="button" class="carousel-next" hidden>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d={carouselNextIcon} /></svg>
        </button>
      </Show>
      <div class="carousel-viewport" role="group">{props.children}</div>
      <Show when={!props.hideIndicators}><div class="carousel-indicators" role="group" hidden /></Show>
      <div class="carousel-status" aria-live="polite" aria-atomic="true" />
    </section>
  )
}

export interface CarouselSlideProps extends CarouselSlideOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children'> {
  children?: JSX.Element
}

export function CarouselSlide(props: CarouselSlideProps) {
  const rest = omit(props, 'label', 'thumbnail', 'class', 'children')
  return (
    <div {...rest} class={['carousel-slide', props.class]} role="group" data-label={props.label} data-thumbnail={props.thumbnail}>
      {props.children}
    </div>
  )
}
