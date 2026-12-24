<script setup lang="ts">
import '@umstack/core/css/toast'
import { ToastTimer, bindToastTimer } from '@umstack/core'
import type { SemanticColor, ToastVariant } from '@umstack/core/types'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps<{
  color?: SemanticColor
  variant?: ToastVariant
  closeable?: boolean
  exiting?: boolean
  duration?: number
}>()

const emit = defineEmits<{
  close: []
}>()

const toastRef = ref<HTMLDivElement | null>(null)
const resolvedDuration = computed(() =>
  props.duration !== undefined && Number.isFinite(props.duration) && props.duration > 0
    ? props.duration
    : 0,
)

let dismissed = false
let lastDuration = 0
let unbind: (() => void) | undefined

function dismiss() {
  if (dismissed) return
  dismissed = true
  timer.stop()
  emit('close')
}

const timer = new ToastTimer(dismiss)

function syncDuration() {
  if (!toastRef.value || dismissed) return
  const ms = resolvedDuration.value
  if (ms !== lastDuration) {
    lastDuration = ms
    timer.start(ms)
  }
}

onMounted(() => {
  if (!toastRef.value) return
  unbind = bindToastTimer(toastRef.value, timer)
  syncDuration()
})

watch(resolvedDuration, syncDuration)

onUnmounted(() => {
  unbind?.()
  unbind = undefined
  timer.stop()
})
</script>

<template>
  <div
    ref="toastRef"
    class="toast"
    role="alert"
    :data-variant="variant"
    :data-color="color"
    :data-exiting="exiting ? 'true' : undefined"
    :inert="exiting || undefined"
  >
    <span v-if="$slots.icon" class="toast-icon" aria-hidden="true"><slot name="icon" /></span>
    <div class="toast-body">
      <div v-if="$slots.title" class="toast-title"><slot name="title" /></div>
      <div v-if="$slots.default" class="toast-description"><slot /></div>
    </div>
    <button
      v-if="closeable"
      type="button"
      class="toast-close"
      aria-label="Dismiss"
      @click="dismiss"
    >
      <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="18" x2="6" y1="6" y2="18" />
        <line x1="6" x2="18" y1="6" y2="18" />
      </svg>
    </button>
    <div
      v-if="resolvedDuration > 0"
      :key="resolvedDuration"
      class="toast-progress"
      aria-hidden="true"
      :style="{ '--toast-duration': `${resolvedDuration}ms` }"
    />
  </div>
</template>
