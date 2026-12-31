import { useLayoutEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from 'react'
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
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/carousel'

export type { CarouselLabels } from '@umstack/core'

export interface CarouselProps extends CarouselOptions, Omit<HTMLAttributes<HTMLElement>, keyof CarouselOptions> {
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function Carousel(props: CarouselProps) {
  const {
    index,
    defaultIndex,
    onIndexChange,
    label,
    slidesPerView,
    slidesPerMove,
    loop,
    orientation,
    mouseDrag,
    autoplay,
    autoplayInterval,
    hideControls,
    hideIndicators,
    disableAnimation,
    labels,
    i18n: propsI18n,
    className,
    style,
    children,
    ref,
    ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const contextI18n = useI18n(root)
  const resolvedI18n = propsI18n ?? contextI18n
  const latest = useRef<CarouselOptions>({ ...props, i18n: resolvedI18n })
  const controller = useRef<CarouselController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  // Declared before the connection so that the first sync reads committed props.
  useLayoutEffect(() => {
    latest.current = { ...props, i18n: resolvedI18n }
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new CarouselController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return (
    <section
      {...rest}
      ref={mergedRef}
      className={cls('carousel', className)}
      style={{ ...carouselStyle({ slidesPerView }), ...style } as CSSProperties}
      aria-label={label}
      data-orientation={orientation}
      data-disable-animation={disableAnimation ? '' : undefined}
    >
      {autoplay && (
        <button type="button" className="carousel-rotation" hidden>
          <svg className="carousel-play" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d={carouselPlayIcon} /></svg>
          <svg className="carousel-pause" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d={carouselPauseIcon} /></svg>
        </button>
      )}
      {!hideControls && (
        <>
          <button type="button" className="carousel-previous" hidden>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={carouselPreviousIcon} /></svg>
          </button>
          <button type="button" className="carousel-next" hidden>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={carouselNextIcon} /></svg>
          </button>
        </>
      )}
      <div className="carousel-viewport" role="group">{children}</div>
      {!hideIndicators && <div className="carousel-indicators" role="group" hidden />}
      <div className="carousel-status" aria-live="polite" aria-atomic="true" />
    </section>
  )
}

export interface CarouselSlideProps extends CarouselSlideOptions, HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>
}

export function CarouselSlide({ label, thumbnail, className, children, ...rest }: CarouselSlideProps) {
  return (
    <div {...rest} className={cls('carousel-slide', className)} role="group" data-label={label} data-thumbnail={thumbnail}>
      {children}
    </div>
  )
}
