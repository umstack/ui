<script setup lang="ts">
import '@umstack/core/css/snap-row'
import { useI18n } from './i18n.js'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  SnapRowController,
  snapRowItemLabel,
  snapRowLabels,
  snapRowPositionText,
  snapRowStyle,
  type SnapRowAlign,
  type SnapRowLabels,
} from '@umstack/core'

export interface SnapRowProps {
  label?: string
  itemWidth?: number | string
  gap?: number | string
  snapAlign?: SnapRowAlign
  index?: number
  defaultIndex?: number
  hideControls?: boolean
  labels?: Partial<SnapRowLabels>
}

const props = withDefaults(defineProps<SnapRowProps>(), {
  snapAlign: 'start',
  defaultIndex: 0,
})

const emit = defineEmits<{
  indexChange: [index: number]
  'update:index': [index: number]
}>()

const trackRef = ref<HTMLDivElement | null>(null)
const currentIndex = ref(props.index ?? props.defaultIndex)
const total = ref(0)
let controller: SnapRowController | undefined

const i18n = useI18n()
const copy = computed(() => snapRowLabels(props.labels, props.label, i18n.value))
const trackStyle = computed(() => snapRowStyle(props))
const activeIndex = computed(() => (props.index !== undefined ? props.index : currentIndex.value))
const indices = computed(() => Array.from({ length: total.value }, (_, i) => i))

onMounted(() => {
  if (!trackRef.value) return
  controller = new SnapRowController({
    getOptions: () => ({
      label: props.label,
      itemWidth: props.itemWidth,
      gap: props.gap,
      snapAlign: props.snapAlign,
      index: props.index,
      defaultIndex: props.defaultIndex,
      hideControls: props.hideControls,
      labels: props.labels,
      onIndexChange: next => {
        emit('update:index', next)
        emit('indexChange', next)
      },
    }),
    onUpdate: state => {
      currentIndex.value = state.index
      total.value = state.total
    },
  })
  controller.connect(trackRef.value)
})

onBeforeUnmount(() => {
  controller?.disconnect()
  controller = undefined
})

watch(() => props.index, () => {
  controller?.syncControlled()
}, { flush: 'post' })
</script>

<template>
  <section class="snap-row" :aria-label="copy.label">
    <div
      ref="trackRef"
      class="snap-row-track"
      role="group"
      :aria-label="copy.label"
      tabindex="0"
      :data-snap-align="snapAlign"
      :style="trackStyle"
    >
      <slot />
    </div>
    <div class="snap-row-footer">
      <div v-if="!hideControls" class="snap-row-controls">
        <button
          type="button"
          class="snap-row-button"
          :aria-label="copy.previous"
          :aria-disabled="activeIndex <= 0 || total <= 1"
          @click="controller?.step(-1)"
        >
          <span aria-hidden="true" class="um-mirror-rtl">&#8592;</span>
        </button>
        <button
          type="button"
          class="snap-row-button"
          :aria-label="copy.next"
          :aria-disabled="activeIndex >= total - 1 || total <= 1"
          @click="controller?.step(1)"
        >
          <span aria-hidden="true" class="um-mirror-rtl">&#8594;</span>
        </button>
      </div>
      <div class="snap-row-indicators">
        <button
          v-for="i in indices"
          :key="i"
          type="button"
          class="snap-row-dot"
          :aria-label="snapRowItemLabel(i, total, copy.item)"
          :aria-current="i === activeIndex ? 'true' : undefined"
          @click="controller?.goTo(i)"
        />
      </div>
      <output class="snap-row-position" aria-live="polite">
        {{ snapRowPositionText(activeIndex, total, copy.position) }}
      </output>
    </div>
  </section>
</template>
