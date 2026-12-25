<script setup lang="ts">
import '@umstack/core/css/navigation-progress'
import { onMounted, onUnmounted, ref, watch } from 'vue'
import {
  NavigationProgressController,
  type NavigationApiLike,
  type NavigationProgressOptions,
  type NavigationProgressPosition,
  type NavigationProgressSnapshot,
  type SemanticColor,
} from '@umstack/core'

export interface NavigationProgressProps {
  active?: boolean
  value?: number
  useNavigationApi?: boolean
  delay?: number
  position?: NavigationProgressPosition
  color?: SemanticColor
  label?: string
  navigation?: NavigationApiLike | null
}

const props = withDefaults(defineProps<NavigationProgressProps>(), {
  active: undefined,
  useNavigationApi: true,
  delay: 120,
  position: 'fixed',
  color: 'primary',
  label: 'Page loading',
  navigation: undefined,
})

const emit = defineEmits<{
  progressChange: [snapshot: NavigationProgressSnapshot]
}>()

const readOptions = (): NavigationProgressOptions => ({
  active: props.active,
  value: props.value,
  useNavigationApi: props.useNavigationApi,
  delay: props.delay,
  position: props.position,
  color: props.color,
  label: props.label,
  navigation: props.navigation,
})

let controller: NavigationProgressController | undefined
const barRef = ref<HTMLDivElement | null>(null)
const snapshot = ref<NavigationProgressSnapshot>(new NavigationProgressController(readOptions(), () => {}).snapshot)

const syncBar = () => {
  barRef.value?.style.setProperty('--navigation-progress-scale', String(snapshot.value.value / 100))
}

onMounted(() => {
  controller = new NavigationProgressController(readOptions(), next => {
    snapshot.value = next
    syncBar()
    emit('progressChange', next)
  })
  controller.connect()
  snapshot.value = controller.snapshot
  syncBar()
})

watch(
  () => [props.active, props.value, props.useNavigationApi, props.delay, props.navigation],
  () => {
    controller?.update(readOptions())
    if (controller) snapshot.value = controller.snapshot
    syncBar()
  },
)

onUnmounted(() => {
  controller?.disconnect()
  controller = undefined
})

defineExpose({
  start: () => controller?.start(),
  set: (v: number) => controller?.set(v),
  done: () => controller?.done(),
  reset: () => controller?.reset(),
})
</script>

<template>
  <div
    role="progressbar"
    class="navigation-progress"
    :aria-label="label"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="snapshot.value"
    :aria-hidden="!snapshot.visible"
    :data-position="position"
    :data-color="color"
    :data-visible="snapshot.visible ? 'true' : undefined"
  >
    <div ref="barRef" class="navigation-progress-bar" />
  </div>
</template>
