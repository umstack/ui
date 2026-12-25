<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CountUpController, formatCountUpValue } from '@umstack/core'
import type { CountUpProps } from './small-display-types.js'
import '@umstack/core/css/count-up'

const props = defineProps<CountUpProps>()
const emit = defineEmits<{ complete: [value: number] }>()
const root = ref<HTMLSpanElement>()
const display = ref(formatCountUpValue(props.value, props))
const animating = ref(false)
let controller: CountUpController | undefined

onMounted(() => {
  controller = new CountUpController({
    getOptions: () => ({
      ...props,
      onComplete: value => emit('complete', value),
    }),
    getElement: () => root.value,
    onFrame: (text, isAnimating) => {
      display.value = text
      animating.value = isAnimating
    },
  })
  controller.connect()
})

watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <span ref="root" class="count-up" :data-animating="animating ? '' : undefined">{{ display }}</span>
</template>
