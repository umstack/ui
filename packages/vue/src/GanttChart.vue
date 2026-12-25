<script setup lang="ts">
import '@umstack/core/css/gantt-chart'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { GanttChartController } from '@umstack/core'
import type { GanttScale, GanttTask, GanttTaskChangeEvent } from '@umstack/core'
import type { GanttChartProps } from './gantt-chart-types.js'

const props = defineProps<GanttChartProps>()
const emit = defineEmits<{
  'update:scale': [scale: GanttScale]
  scaleChange: [scale: GanttScale]
  selectTask: [task: GanttTask]
  taskChange: [change: GanttTaskChangeEvent]
}>()
const root = ref<HTMLElement>()
let controller: GanttChartController | undefined

onMounted(() => {
  controller = new GanttChartController(root.value!, () => ({
    ...props,
    onScaleChange(scale) {
      emit('update:scale', scale)
      emit('scaleChange', scale)
    },
    onSelectTask(task) { emit('selectTask', task) },
    onTaskChange(change) { emit('taskChange', change) },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <section ref="root" class="gantt-chart" :aria-label="label"></section>
</template>
