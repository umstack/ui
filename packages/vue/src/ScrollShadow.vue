<script setup lang="ts">
import '@umstack/core/css/scroll-shadow'
import { scrollShadowState } from '@umstack/core'
import type { Orientation, Size } from '@umstack/core/types'
import { ref, onMounted } from 'vue'

const props = withDefaults(defineProps<{
  size?: Size
  orientation?: Orientation
  hideScrollBar?: boolean
}>(), {
  orientation: 'vertical',
})

const scrollState = ref<string | undefined>(undefined)
const containerRef = ref<HTMLDivElement | null>(null)

function updateScroll() {
  const el = containerRef.value
  if (!el) return
  scrollState.value = scrollShadowState(el, props.orientation)
}

onMounted(() => {
  updateScroll()
})
</script>

<template>
  <div
    ref="containerRef"
    class="scroll-shadow"
    :data-size="size"
    :data-orientation="orientation"
    :data-scroll="scrollState"
    :data-hide-scrollbar="hideScrollBar ? '' : undefined"
    @scroll="updateScroll"
  >
    <slot />
  </div>
</template>
