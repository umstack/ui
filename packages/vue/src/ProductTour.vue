<script setup lang="ts">
import '@umstack/core/css/button'
import '@umstack/core/css/product-tour'
import { ref } from 'vue'
import { productTourView } from '@umstack/core'
import type { ProductTourOptions, TourEndDetails, TourStep } from '@umstack/core'
import type { ProductTourProps } from './product-tour.js'
import { useI18n } from './i18n.js'
import { useProductTour } from './use-product-tour.js'

const props = defineProps<ProductTourProps>()
const emit = defineEmits<{
  'update:open': [open: boolean]
  openChange: [open: boolean]
  stepChange: [index: number, step: TourStep]
  end: [details: TourEndDetails]
}>()

const root = ref<HTMLElement | null>(null)
const i18n = useI18n()
const view = useProductTour(root, false, state => {
  const options: ProductTourOptions = {
    ...props,
    i18n: props.i18n ?? i18n.value,
    onOpenChange: open => {
      emit('update:open', open)
      emit('openChange', open)
    },
    onStepChange: (index, step) => emit('stepChange', index, step),
    onEnd: details => emit('end', details),
  }
  return { options, view: productTourView(state, options) }
})
</script>

<template>
  <div ref="root" class="product-tour" :dir="i18n.hasProvider ? i18n.direction : undefined" popover="manual" :hidden="!view.open" :data-disable-animation="disableAnimation ? '' : undefined">
    <div class="product-tour-ring" aria-hidden="true" />
    <div class="product-tour-card" role="dialog" tabindex="-1" :aria-labelledby="view.labelledBy" :aria-describedby="view.describedBy">
      <div aria-live="polite" aria-atomic="true">
        <div :id="view.progressId" class="product-tour-progress">{{ view.progress }}</div>
        <div :id="view.titleId" class="product-tour-title">{{ view.title }}</div>
        <div :id="view.contentId" class="product-tour-content" :hidden="!view.content">{{ view.content }}</div>
      </div>
      <div class="product-tour-actions">
        <button type="button" class="btn" data-size="sm" data-variant="light" data-color="default" data-tour-action="skip" :hidden="view.last">{{ view.skipLabel }}</button>
        <button type="button" class="btn" data-size="sm" data-variant="bordered" data-color="default" data-tour-action="previous" :hidden="view.first">{{ view.previousLabel }}</button>
        <button type="button" class="btn" data-size="sm" data-variant="solid" data-color="primary" data-tour-action="next">{{ view.nextLabel }}</button>
      </div>
    </div>
  </div>
</template>
