import type { FeatureHintOptions, ProductTourOptions } from '@umstack/core'

/** Option callbacks are the `update:open`/`openChange`, `stepChange` and `end` events in Vue. */
export interface ProductTourProps extends Omit<ProductTourOptions, 'onOpenChange' | 'onStepChange' | 'onEnd'> {}
export interface FeatureHintProps extends Omit<FeatureHintOptions, 'onOpenChange' | 'onEnd'> {}

export { default as ProductTour } from './ProductTour.vue'
export { default as FeatureHint } from './FeatureHint.vue'
export type { TourEndDetails, TourStep, TourTarget } from '@umstack/core'
