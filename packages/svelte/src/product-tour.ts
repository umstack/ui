import type { FeatureHintOptions, ProductTourOptions } from '@umstack/core'

export interface ProductTourProps extends ProductTourOptions {
  class?: string
}

export interface FeatureHintProps extends FeatureHintOptions {
  class?: string
}

export { default as ProductTour } from './ProductTour.svelte'
export { default as FeatureHint } from './FeatureHint.svelte'
export type { TourEndDetails, TourStep, TourTarget } from '@umstack/core'
