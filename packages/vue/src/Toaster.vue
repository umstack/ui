<script setup lang="ts">
import '@umstack/core/css/toast'
import type { ToastPlacement, ToastQueue, ToastQueueSnapshot } from '@umstack/core'
import {
  computed,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  watch,
} from 'vue'
import Toast from './Toast.vue'
import ToastRegion from './ToastRegion.vue'
import { TOAST_QUEUE_KEY, defaultToastQueue, type ToastContent } from './toast-queue.js'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  queue?: ToastQueue<ToastContent>
  placement?: ToastPlacement
  label?: string
}>(), {
  label: 'Notifications',
})

const activeQueue = computed(() => props.queue ?? defaultToastQueue)
provide(TOAST_QUEUE_KEY, () => activeQueue.value)

const snapshot = shallowRef<ToastQueueSnapshot<ToastContent>>(activeQueue.value.getServerSnapshot())
const regionComp = ref<{ el: HTMLDivElement | null } | null>(null)

let stopQueue: (() => void) | undefined
let stopWatchQueue: (() => void) | undefined
let stopFocusListeners: (() => void) | undefined
let previousFocus: HTMLElement | null = null
let focusedToast: { id: string; index: number } | null = null
let pendingFocus: { index: number } | null = null

onMounted(() => {
  stopWatchQueue = watch(
    activeQueue,
    (nextQueue) => {
      stopQueue?.()
      snapshot.value = nextQueue.getSnapshot()
      stopQueue = nextQueue.subscribe(() => {
        snapshot.value = nextQueue.getSnapshot()
      })
    },
    { immediate: true },
  )

  const region = regionComp.value?.el
  if (!region) return

  const onFocusIn = (event: FocusEvent) => {
    if (event.relatedTarget instanceof HTMLElement && !region.contains(event.relatedTarget)) {
      previousFocus = event.relatedTarget
    }
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-toast-id]') : null
    const id = target?.dataset.toastId
    if (id) {
      const index = snapshot.value.visible.findIndex((item) => item.id === id)
      focusedToast = { id, index: Math.max(0, index) }
    }
  }

  const onFocusOut = (event: FocusEvent) => {
    if (event.relatedTarget instanceof Node && !region.contains(event.relatedTarget)) {
      focusedToast = null
    }
  }

  region.addEventListener('focusin', onFocusIn)
  region.addEventListener('focusout', onFocusOut)
  stopFocusListeners = () => {
    region.removeEventListener('focusin', onFocusIn)
    region.removeEventListener('focusout', onFocusOut)
  }
})

watch(
  () => snapshot.value.visible,
  (visible) => {
    const focused = focusedToast
    const focusedRemoved = focused !== null && !visible.some((item) => item.id === focused.id)
    const pending = pendingFocus
    if (!pending && !focusedRemoved) return

    const targetIndex = pending ? pending.index : focused!.index
    pendingFocus = null
    focusedToast = null

    const region = regionComp.value?.el
    const toasts = region ? Array.from(region.querySelectorAll<HTMLElement>('.toast')) : []
    const nextClose = toasts[targetIndex]?.querySelector<HTMLButtonElement>('.toast-close')
      ?? toasts[targetIndex - 1]?.querySelector<HTMLButtonElement>('.toast-close')
      ?? region?.querySelector<HTMLButtonElement>('.toast-close')

    if (nextClose?.isConnected) {
      nextClose.focus()
    } else if (previousFocus?.isConnected) {
      previousFocus.focus()
    }
  },
  { flush: 'post' },
)

onBeforeUnmount(() => {
  stopWatchQueue?.()
  stopWatchQueue = undefined
  stopQueue?.()
  stopQueue = undefined
  stopFocusListeners?.()
  stopFocusListeners = undefined
})

function dismissToast(id: string) {
  const index = snapshot.value.visible.findIndex((item) => item.id === id)
  const region = regionComp.value?.el
  if (region) {
    const toastEl = Array.from(region.querySelectorAll<HTMLElement>('[data-toast-id]'))
      .find((node) => node.dataset.toastId === id)
    if (toastEl?.contains(document.activeElement)) {
      pendingFocus = { index: Math.max(0, index) }
    }
  }
  activeQueue.value.dismiss(id)
}
</script>

<template>
  <slot />
  <ToastRegion ref="regionComp" v-bind="$attrs" :placement="placement" :label="label">
    <Toast
      v-for="item in snapshot.visible"
      :key="item.id"
      :toast-id="item.id"
      :timer-revision="item.timerRevision"
      :title="item.title"
      :description="item.description"
      :icon="item.icon"
      :action="item.action"
      :color="item.color"
      :variant="item.variant"
      :closeable="item.closeable"
      :duration="item.duration"
      @close="dismissToast(item.id)"
    />
  </ToastRegion>
</template>
