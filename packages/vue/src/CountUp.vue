<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CountUpController, formatCountUpValue } from '@umstack/core'
import type { CountUpProps } from './small-display-types.js'
import '@umstack/core/css/count-up'

const props = defineProps<CountUpProps>()
const emit = defineEmits<{ complete: [value: number] }>()
const root = ref<HTMLSpanElement>()
const finalText = formatCountUpValue(props.value, props)
const shown = ref({ text: finalText, animating: false, finalText })
let controller: CountUpController | undefined

onMounted(() => {
  controller = new CountUpController({
    getOptions: () => ({
      ...props,
      onComplete: value => emit('complete', value),
    }),
    getElement: () => root.value,
    onFrame: (text, animating, finalText) => { shown.value = { text, animating, finalText } },
  })
  controller.connect()
})

watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <span ref="root" class="count-up" :data-animating="shown.animating ? '' : undefined">
    <template v-if="shown.animating">
      <span aria-hidden="true">{{ shown.text }}</span>
      <span class="count-up-final">{{ shown.finalText }}</span>
    </template>
    <template v-else>{{ shown.text }}</template>
  </span>
</template>
