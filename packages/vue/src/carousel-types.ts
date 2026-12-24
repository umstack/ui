import type { CarouselOptions, CarouselSlideOptions } from '@umstack/core'

export interface CarouselProps extends Omit<CarouselOptions, 'onIndexChange'> {}
export interface CarouselSlideProps extends CarouselSlideOptions {}
