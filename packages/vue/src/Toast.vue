<script setup lang="ts">
import '@umstack/core/css/toast'
import { ToastTimer, bindToastTimer } from '@umstack/core'
import type { SemanticColor, ToastVariant } from '@umstack/core/types'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { ToastContent } from './toast-queue.js'
import { useI18n } from './i18n.js'

const i18n = useI18n()

const props = withDefaults(defineProps<{
  title?: ToastContent
  description?: ToastContent
  icon?: ToastContent
  action?: ToastContent
  color?: SemanticColor
  variant?: ToastVariant
  closeable?: boolean
  exiting?: boolean
  duration?: number
  toastId?: string
  timerRevision?: number
}>(), {
  timerRevision: 0,
})

const emit = defineEmits<{
  close: []
}>()

const toastRef = ref<HTMLDivElement | null>(null)
const resolvedDuration = computed(() =>
  props.duration !== undefined && Number.isFinite(props.duration) && props.duration > 0
    ? props.duration
    : 0,
)

const hasContent = (value: ToastContent | undefined): boolean =>
  value !== undefined && value !== null && value !== false && value !== ''

function RenderContent(p: { content: ToastContent | undefined }) {
  if (typeof p.content === 'function') return p.content()
  return p.content ?? null
}

let dismissed = false
let lastDuration = -1
let lastRevision = -1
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
  const rev = props.timerRevision
  if (ms !== lastDuration || rev !== lastRevision) {
    lastDuration = ms
    lastRevision = rev
    timer.start(ms)
  }
}

onMounted(() => {
  if (!toastRef.value) return
  unbind = bindToastTimer(toastRef.value, timer)
  syncDuration()
})

watch([resolvedDuration, () => props.timerRevision], syncDuration)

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
    :data-toast-id="toastId"
    :inert="exiting || undefined"
  >
    <span v-if="$slots.icon || hasContent(icon)" class="toast-icon" aria-hidden="true">
      <slot name="icon"><RenderContent :content="icon" /></slot>
    </span>
    <div class="toast-body">
      <div v-if="$slots.title || hasContent(title)" class="toast-title">
        <slot name="title"><RenderContent :content="title" /></slot>
      </div>
      <div v-if="$slots.default || hasContent(description)" class="toast-description">
        <slot><RenderContent :content="description" /></slot>
      </div>
    </div>
    <div v-if="$slots.action || hasContent(action)" class="toast-action">
      <slot name="action"><RenderContent :content="action" /></slot>
    </div>
    <button
      v-if="closeable"
      type="button"
      class="toast-close"
      :aria-label="i18n.t('toast.dismiss', 'Dismiss')"
      @click="dismiss"
    >
      <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="18" x2="6" y1="6" y2="18" />
        <line x1="6" x2="18" y1="6" y2="18" />
      </svg>
    </button>
    <div
      v-if="resolvedDuration > 0"
      :key="`${resolvedDuration}-${timerRevision}`"
      class="toast-progress"
      aria-hidden="true"
      :style="{ '--toast-duration': `${resolvedDuration}ms` }"
    />
  </div>
</template>
