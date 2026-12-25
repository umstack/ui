<script setup lang="ts">
import '@umstack/core/css/masonry'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { MasonryController, masonryStyle, type MasonryOptions } from '@umstack/core'

export type MasonryProps = MasonryOptions

const props = withDefaults(defineProps<MasonryProps>(), {
  rowUnit: 1,
})

const rootRef = ref<HTMLDivElement | null>(null)
const style = computed(() => masonryStyle(props))
const autoFit = computed(() => style.value['--masonry-min'] !== undefined)
let controller: MasonryController | undefined

onMounted(() => {
  if (!rootRef.value) return
  controller = new MasonryController(() => props.rowUnit)
  controller.connect(rootRef.value)
})

onBeforeUnmount(() => {
  controller?.disconnect()
  controller = undefined
})

watch(() => [props.columns, props.minItemWidth, props.gap, props.rowUnit], () => {
  controller?.layout()
}, { flush: 'post' })
</script>

<template>
  <div
    ref="rootRef"
    class="masonry"
    :data-auto-fit="autoFit ? '' : undefined"
    :style="style"
  >
    <slot />
  </div>
</template>
