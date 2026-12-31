<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ImageCompareController, imageCompareView } from '@umstack/core'
import type { ImageCompareProps } from './image-compare-types.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/image-compare'

const props = withDefaults(defineProps<ImageCompareProps>(), {
  disabled: undefined,
  readOnly: undefined,
})
const emit = defineEmits<{ 'update:position': [position: number]; positionChange: [position: number] }>()
const contextI18n = useI18n()
const options = computed(() => ({ ...props, i18n: props.i18n ?? contextI18n.value }))
const view = computed(() => imageCompareView(options.value))
// `v-once`: the first render only, also on the server. After that the controller owns everything inside the root.
const root = ref<HTMLElement>()
let controller: ImageCompareController | undefined

onMounted(() => {
  controller = new ImageCompareController(root.value!, () => ({
    ...options.value,
    onPositionChange(position) {
      emit('update:position', position)
      emit('positionChange', position)
    },
  }))
  controller.connect()
})
watch(options, () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section
    ref="root"
    class="image-compare"
    :aria-label="view.label"
    :data-orientation="view.orientation"
    :data-disabled="disabled ? 'true' : undefined"
    :data-readonly="readOnly ? 'true' : undefined"
  >
    <div v-once class="image-compare-stage" :style="{ '--image-compare-position': `${view.position}%` }">
      <img class="image-compare-after" :src="view.after.src" :alt="view.after.alt" />
      <div class="image-compare-before-layer">
        <img class="image-compare-before" :src="view.before.src" :alt="view.before.alt" />
      </div>
      <span v-if="view.before.badge" class="image-compare-badge image-compare-badge-before" aria-hidden="true">{{ view.before.badge }}</span>
      <span v-if="view.after.badge" class="image-compare-badge image-compare-badge-after" aria-hidden="true">{{ view.after.badge }}</span>
      <div class="image-compare-divider" aria-hidden="true"><span class="image-compare-handle"></span></div>
      <input
        class="image-compare-range"
        type="range"
        min="0"
        max="100"
        :step="view.step"
        :value="view.position"
        :name="name"
        :disabled="disabled"
        :aria-readonly="readOnly ? 'true' : undefined"
        :aria-orientation="view.orientation"
        :aria-label="view.sliderLabel"
        :aria-valuetext="view.valueText"
      />
    </div>
  </section>
</template>
