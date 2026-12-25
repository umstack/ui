<script setup lang="ts">
import '@umstack/core/css/button'
import '@umstack/core/css/product-tour'
import { ref } from 'vue'
import { featureHintTour, featureHintView } from '@umstack/core'
import type { FeatureHintOptions, TourEndDetails } from '@umstack/core'
import type { FeatureHintProps } from './product-tour.js'
import { useProductTour } from './use-product-tour.js'

const props = defineProps<FeatureHintProps>()
const emit = defineEmits<{
  'update:open': [open: boolean]
  openChange: [open: boolean]
  end: [details: TourEndDetails]
}>()

const root = ref<HTMLElement | null>(null)
const view = useProductTour(root, true, state => {
  const options: FeatureHintOptions = {
    ...props,
    onOpenChange: open => {
      emit('update:open', open)
      emit('openChange', open)
    },
    onEnd: details => emit('end', details),
  }
  return { options: featureHintTour(options), view: featureHintView(state, options) }
})
</script>

<template>
  <div ref="root" class="product-tour" popover="manual" :hidden="!view.open" :data-disable-animation="disableAnimation ? '' : undefined">
    <div class="product-tour-card" role="group" :aria-labelledby="view.labelledBy" :aria-describedby="view.describedBy">
      <div>
        <div :id="view.titleId" class="product-tour-title" :hidden="!view.title">{{ view.title }}</div>
        <div :id="view.contentId" class="product-tour-content" :hidden="!view.content">{{ view.content }}</div>
      </div>
      <div class="product-tour-actions">
        <button type="button" class="btn" data-size="sm" data-variant="solid" data-color="primary" data-tour-action="next">{{ view.nextLabel }}</button>
      </div>
    </div>
  </div>
</template>
