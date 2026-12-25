<script setup lang="ts">
import '@umstack/core/css/dropdown'
import '@umstack/core/css/gantt-chart'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { GanttChartController } from '@umstack/core'
import type { GanttChartOptions, GanttScale, GanttTask, GanttTaskChangeEvent } from '@umstack/core'
import type { GanttChartProps } from './gantt-chart-types.js'
import { useI18n } from './i18n.js'

const props = defineProps<GanttChartProps>()
const emit = defineEmits<{
  'update:scale': [scale: GanttScale]
  scaleChange: [scale: GanttScale]
  selectTask: [task: GanttTask]
  taskChange: [change: GanttTaskChangeEvent]
}>()
const root = ref<HTMLElement>()
let controller: GanttChartController | undefined

const contextI18n = useI18n()
const options = (): GanttChartOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n.value,
  onScaleChange(scale) {
    emit('update:scale', scale)
    emit('scaleChange', scale)
  },
  onSelectTask(task) { emit('selectTask', task) },
  onTaskChange(change) { emit('taskChange', change) },
})
// The controller fills the element and takes over what the server sent, so Vue must not touch it again.
const content = { innerHTML: GanttChartController.html(options()) }

onMounted(() => {
  controller = new GanttChartController(root.value!, options)
  controller.connect()
})
watch(() => ({ ...props, contextI18n: contextI18n.value }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="gantt-chart" :aria-label="label" v-bind="content"></section>
</template>
