import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { CarouselOptions, CarouselSlideOptions } from '@umstack/core'

export interface CarouselProps
  extends CarouselOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof CarouselOptions> {
  children?: Snippet
}
export interface CarouselSlideProps
  extends CarouselSlideOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof CarouselSlideOptions> {
  children?: Snippet
}

export { default as Carousel } from './Carousel.svelte'
export { default as CarouselSlide } from './CarouselSlide.svelte'
export type { CarouselLabels } from '@umstack/core'
