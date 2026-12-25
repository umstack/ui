<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ImageCompareController } from '@umstack/core'
import type { ImageCompareProps } from './image-compare-types.js'
import '@umstack/core/css/image-compare'

const props = withDefaults(defineProps<ImageCompareProps>(), {
  disabled: undefined,
  readOnly: undefined,
})
const emit = defineEmits<{ 'update:position': [position: number]; positionChange: [position: number] }>()
const root = ref<HTMLElement>()
let controller: ImageCompareController | undefined

onMounted(() => {
  controller = new ImageCompareController(root.value!, () => ({
    ...props,
    onPositionChange(position) {
      emit('update:position', position)
      emit('positionChange', position)
    },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="image-compare" :aria-label="label"></section>
</template>
