<script setup lang="ts">
import { onBeforeUnmount, onMounted, onUpdated, ref, watch } from 'vue'
import {
  CarouselController,
  carouselNextIcon,
  carouselPauseIcon,
  carouselPlayIcon,
  carouselPreviousIcon,
  carouselStyle,
} from '@umstack/core'
import type { CarouselProps } from './carousel-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/carousel'

const props = defineProps<CarouselProps>()
const emit = defineEmits<{ 'update:index': [index: number]; indexChange: [index: number] }>()
defineSlots<{ default?: () => unknown }>()
const root = ref<HTMLElement>()
const i18n = useI18n()
let controller: CarouselController | undefined

onMounted(() => {
  controller = new CarouselController(root.value!, () => ({
    ...props,
    i18n: props.i18n ?? i18n.value,
    onIndexChange(index) {
      emit('update:index', index)
      emit('indexChange', index)
    },
  }))
  controller.connect()
})
// Props the template does not read, such as index, do not trigger an update.
watch(() => ({ ...props, i18n: i18n.value }), () => controller?.sync(), { flush: 'post' })
onUpdated(() => controller?.sync())
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section
    ref="root"
    class="carousel"
    :style="carouselStyle(props)"
    :aria-label="label"
    :data-orientation="orientation"
    :data-disable-animation="disableAnimation ? '' : undefined"
  >
    <button v-if="autoplay" type="button" class="carousel-rotation" hidden>
      <svg class="carousel-play" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path :d="carouselPlayIcon" /></svg>
      <svg class="carousel-pause" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path :d="carouselPauseIcon" /></svg>
    </button>
    <template v-if="!hideControls">
      <button type="button" class="carousel-previous" hidden>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path :d="carouselPreviousIcon" /></svg>
      </button>
      <button type="button" class="carousel-next" hidden>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path :d="carouselNextIcon" /></svg>
      </button>
    </template>
    <div class="carousel-viewport" role="group"><slot /></div>
    <div v-if="!hideIndicators" class="carousel-indicators" role="group" hidden></div>
    <div class="carousel-status" aria-live="polite" aria-atomic="true"></div>
  </section>
</template>
