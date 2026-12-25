<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ImageGalleryController } from '@umstack/core'
import type { ImageGalleryProps } from './image-gallery-types.js'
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
const root = ref<HTMLElement>()
let controller: ImageGalleryController | undefined

onMounted(() => {
  controller = new ImageGalleryController(root.value!, () => ({
    ...props,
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
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="image-gallery" :aria-label="label"></section>
</template>
