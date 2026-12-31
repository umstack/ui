<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ImageGalleryController, imageGalleryStyle, imageGalleryView } from '@umstack/core'
import type { ImageGalleryProps } from './image-gallery-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/image-gallery'

const props = withDefaults(defineProps<ImageGalleryProps>(), {
  open: undefined,
  defaultOpen: undefined,
  loop: undefined,
  zoomable: undefined,
})
const emit = defineEmits<{
  'update:index': [index: number]
  indexChange: [index: number]
  'update:open': [open: boolean]
  openChange: [open: boolean]
}>()
const contextI18n = useI18n()
const options = computed(() => ({ ...props, i18n: props.i18n ?? contextI18n.value }))
const view = computed(() => imageGalleryView(options.value))
// `v-once`: the first render only, also on the server. After that the controller owns everything inside the root.
const initial = view.value
const root = ref<HTMLElement>()
let controller: ImageGalleryController | undefined

onMounted(() => {
  controller = new ImageGalleryController(root.value!, () => ({
    ...options.value,
    onIndexChange(index) {
      emit('update:index', index)
      emit('indexChange', index)
    },
    onOpenChange(open) {
      emit('update:open', open)
      emit('openChange', open)
    },
  }))
  controller.connect()
})
watch(options, () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="image-gallery" :style="imageGalleryStyle(props)" :aria-label="view.label">
    <ul v-once class="image-gallery-grid" role="list" :hidden="view.thumbs.length === 0">
      <li v-for="(thumb, position) in view.thumbs" :key="position" class="image-gallery-item">
        <button type="button" class="image-gallery-thumb" :aria-label="thumb.name">
          <img
            class="image-gallery-thumb-img"
            loading="lazy"
            decoding="async"
            :src="thumb.src"
            :alt="thumb.alt"
            :width="thumb.width"
            :height="thumb.height"
          />
          <span v-if="thumb.caption" class="image-gallery-thumb-caption">{{ thumb.caption }}</span>
        </button>
      </li>
    </ul>
    <p v-if="initial.thumbs.length === 0" class="image-gallery-empty">{{ initial.empty }}</p>
  </section>
</template>
